import { beforeEach, expect, it, vi } from "vitest";

/** A pretend Supabase: two people in one circle, one stranger, and file storage with no bucket yet. */
let files: Record<string, number>, bucket: { public: boolean } | null, gone: string[];
const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const ann = id(1), bea = id(2), xan = id(3);
const circles: Record<string, string> = { [ann]: "c1", [bea]: "c1", [xan]: "c2" };
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status, headers: { "Content-Type": "application/json" } });

async function supabase(input: RequestInfo | URL, init?: RequestInit) {
  const url = new URL(String(input instanceof Request ? input.url : input)), method = init?.method ?? "GET", path = url.pathname;
  const token = new Headers(init?.headers).get("authorization")?.replace("Bearer ", "") ?? "";
  if (path === "/auth/v1/user") return circles[token] ? json({ id: token }) : json({ message: "bad token" }, 401);
  if (path.startsWith("/auth/v1/admin/users/")) { if (method === "DELETE") gone.push(path.split("/").pop()!); return json({}); }
  if (path === "/rest/v1/circle_members") {
    const user = url.searchParams.get("user_id")?.slice(3), circle = url.searchParams.get("circle_id")?.slice(3);
    return json(user ? [{ circle_id: circles[user] }] : Object.keys(circles).filter((u) => circles[u] === circle).map((user_id) => ({ user_id })));
  }
  if (path === "/storage/v1/bucket") { bucket = JSON.parse(String(init!.body)); return json({ name: "avatars" }); }
  if (path === "/storage/v1/object/list/avatars") {
    const { prefix } = JSON.parse(String(init!.body));
    return json(Object.keys(files).filter((f) => f.startsWith(`${prefix}/`)).map((f) => ({ id: f, name: f.split("/")[1] })));
  }
  if (path === "/storage/v1/object/avatars" && method === "DELETE") { for (const f of JSON.parse(String(init!.body)).prefixes) delete files[f]; return json([]); }
  if (path.startsWith("/storage/v1/object/avatars/") && method === "POST") {
    if (!bucket) return json({ statusCode: "404", error: "Bucket not found", message: "Bucket not found" }, 400);
    const f = path.slice("/storage/v1/object/avatars/".length);
    files[f] = 1;
    return json({ Key: f, Id: f });
  }
  if (path === "/storage/v1/object/list/moments") return json([]);
  throw new Error(`unexpected ${method} ${path}`);
}

beforeEach(() => {
  files = {}; bucket = null; gone = [];
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://db.test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
  vi.stubGlobal("fetch", vi.fn(supabase));
  vi.resetModules();
});
const ask = (who: string, method = "GET", body?: Uint8Array<ArrayBuffer>) => new Request("http://app.test/api/photo", { method, body, headers: { Authorization: `Bearer ${who}` } });
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2]);

it("saves, shares with the circle only, replaces and removes", async () => {
  const { GET, PUT, DELETE } = await import("./route");
  const first = await (await PUT(ask(ann, "PUT", jpeg))).json();
  expect(first).toMatchObject({ id: ann, url: expect.stringMatching(/\/object\/public\/avatars\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/) });
  expect(bucket?.public).toBe(true);
  expect(await (await GET(ask(bea))).json()).toEqual({ [ann]: first.url });
  expect(await (await GET(ask(xan))).json()).toEqual({});
  const second = await (await PUT(ask(ann, "PUT", jpeg))).json();
  expect(second.url).not.toBe(first.url);
  expect(Object.keys(files)).toHaveLength(1);
  expect((await DELETE(ask(bea, "DELETE"))).status).toBe(204);
  expect(Object.keys(files)).toHaveLength(1);
  expect((await DELETE(ask(ann, "DELETE"))).status).toBe(204);
  expect(files).toEqual({});
});

it("turns away strangers, other file types and huge files", async () => {
  const { GET, PUT } = await import("./route");
  expect((await GET(ask("nobody"))).status).toBe(401);
  expect((await PUT(ask("nobody", "PUT", jpeg))).status).toBe(401);
  expect((await PUT(ask(ann, "PUT", new TextEncoder().encode("<svg onload=x>")))).status).toBe(415);
  const huge = new Uint8Array(400_001); huge.set(jpeg);
  expect((await PUT(ask(ann, "PUT", huge))).status).toBe(413);
  expect(files).toEqual({});
});

it("deletes the photo along with the account", async () => {
  const { PUT } = await import("./route");
  await PUT(ask(ann, "PUT", jpeg));
  const { DELETE } = await import("../account/route");
  expect((await DELETE(ask(ann, "DELETE"))).status).toBe(204);
  expect(files).toEqual({});
  expect(gone).toEqual([ann]);
});
