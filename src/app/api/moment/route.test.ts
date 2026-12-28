import { beforeEach, expect, it, vi } from "vitest";

/** A pretend Supabase: Ann and Bea share a circle, Xan is in another. Storage has no bucket yet. */
interface Row { id: string; user_id: string; circle_id: string; day: string; file: string; goal: string | null; caption: string }
let rows: Row[], files: string[], bucket: { public: boolean } | null, cleared: string[];
const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const ann = id(1), bea = id(2), xan = id(3);
const circles: Record<string, string> = { [ann]: "c1", [bea]: "c1", [xan]: "c2" };
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status, headers: { "Content-Type": "application/json" } });

async function supabase(input: RequestInfo | URL, init?: RequestInit) {
  const url = new URL(String(input instanceof Request ? input.url : input)), method = init?.method ?? "GET", path = url.pathname, q = url.searchParams;
  const token = new Headers(init?.headers).get("authorization")?.replace("Bearer ", "") ?? "";
  const one = new Headers(init?.headers).get("accept")?.includes("pgrst.object");
  const body = typeof init?.body === "string" ? JSON.parse(init.body) : null;
  if (path === "/auth/v1/user") return circles[token] ? json({ id: token }) : json({ message: "bad token" }, 401);
  if (path === "/rest/v1/circle_members") return json(q.get("user_id")?.startsWith("eq.") ? [{ circle_id: circles[q.get("user_id")!.slice(3)] }] : []);
  if (path === "/rest/v1/profiles") return json({ name: "Ann" });
  if (path === "/rest/v1/push_subscriptions") return json([]);
  if (path === "/rest/v1/moment_reactions") { cleared.push(q.get("moment_id")!.slice(3)); return json([]); }
  if (path === "/rest/v1/moments") {
    if (method === "POST") {
      const old = rows.find((r) => r.user_id === body.user_id && r.day === body.day), row = { id: old?.id ?? id(rows.length + 5), ...body };
      rows = [...rows.filter((r) => r !== old), row];
      return json(one ? row : [row]);
    }
    const hit = rows.filter((r) => [...q].every(([k, v]) => k === "select" || (v.startsWith("eq.") ? r[k as keyof Row] === v.slice(3) : v.slice(4, -1).split(",").includes(String(r[k as keyof Row])))));
    if (method === "DELETE") rows = rows.filter((r) => !hit.includes(r));
    return json(hit);
  }
  if (path === "/storage/v1/bucket") { bucket = body; return json({ name: "moments" }); }
  if (path === "/storage/v1/object/sign/moments") return json(body.paths.map((p: string) => ({ path: p, signedURL: `/object/sign/moments/${p}?token=t`, error: null })));
  if (path === "/storage/v1/object/moments" && method === "DELETE") { files = files.filter((f) => !body.prefixes.includes(f)); return json([]); }
  if (path.startsWith("/storage/v1/object/moments/") && method === "POST") {
    if (!bucket) return json({ statusCode: "404", error: "Bucket not found", message: "Bucket not found" }, 400);
    files.push(path.slice("/storage/v1/object/moments/".length));
    return json({ Key: path, Id: "x" });
  }
  throw new Error(`unexpected ${method} ${path}`);
}

beforeEach(() => {
  rows = []; files = []; bucket = null; cleared = [];
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://db.test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
  vi.stubGlobal("fetch", vi.fn(supabase));
  vi.resetModules();
});
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2]), today = new Date().toISOString().slice(0, 10);
const post = (who: string, more: Record<string, string> = {}, bytes = jpeg) => {
  const f = new FormData();
  f.set("photo", new Blob([bytes], { type: "image/jpeg" }), "photo.jpg");
  for (const [k, v] of Object.entries({ day: today, goal: "eat", caption: "Yum", ...more })) f.set(k, v);
  return new Request("http://app.test/api/moment", { method: "POST", body: f, headers: { Authorization: `Bearer ${who}` } });
};
const ask = (who: string, query: string, method = "GET") => new Request(`http://app.test/api/moment?${query}`, { method, headers: { Authorization: `Bearer ${who}` } });

it("keeps photos private to the circle, one a day", async () => {
  const { GET, POST, DELETE } = await import("./route");
  const first = await (await POST(post(ann))).json();
  expect(first).toMatchObject({ user_id: ann, goal: "eat", caption: "Yum" });
  expect(bucket?.public).toBe(false);
  expect(Object.keys(await (await GET(ask(bea, `files=${first.file}`))).json())).toEqual([first.file]);
  expect(await (await GET(ask(xan, `files=${first.file}`))).json()).toEqual({});
  const second = await (await POST(post(ann, { goal: "", caption: "Better" }))).json();
  expect(second).toMatchObject({ id: first.id, goal: null });
  expect(cleared).toEqual([first.id]);
  expect(files).toEqual([`${ann}/${second.file}.jpg`]);
  await DELETE(ask(bea, `id=${second.id}`, "DELETE"));
  expect(rows).toHaveLength(1);
  expect((await DELETE(ask(ann, `id=${second.id}`, "DELETE"))).status).toBe(204);
  expect(rows).toEqual([]);
  expect(files).toEqual([]);
});

it("turns away strangers and anything that isn't a sensible photo", async () => {
  const { GET, POST } = await import("./route");
  expect((await GET(ask("nobody", `files=${id(9)}`))).status).toBe(401);
  expect((await POST(post("nobody"))).status).toBe(401);
  expect((await POST(post(ann, {}, new TextEncoder().encode("<svg onload=x>")))).status).toBe(415);
  expect((await POST(post(ann, { day: "2020-01-01" }))).status).toBe(400);
  expect((await POST(post(ann, { goal: "nap" }))).status).toBe(400);
  const huge = new Uint8Array(2_000_001); huge.set(jpeg);
  expect((await POST(post(ann, {}, huge))).status).toBe(413);
  expect(files).toEqual([]);
});
