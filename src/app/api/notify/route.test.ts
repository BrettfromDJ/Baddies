import { beforeEach, expect, it, vi } from "vitest";

const sent = vi.fn(async (..._: unknown[]) => ({}));
vi.mock("@/lib/server/push", () => ({ pushTo: sent }));
const now = () => new Date().toISOString(), old = "2020-01-01T00:00:00Z";
let awards: { user_id: string; kind: string; earned_at: string }[];
const circles: Record<string, string> = { ann: "c1", bea: "c1", cat: "c1", xan: "c2" };
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status, headers: { "Content-Type": "application/json" } });

async function supabase(input: RequestInfo | URL, init?: RequestInit) {
  const url = new URL(String(input instanceof Request ? input.url : input)), q = url.searchParams, table = url.pathname.split("/").pop();
  const token = new Headers(init?.headers).get("authorization")?.replace("Bearer ", "") ?? "", user = q.get("user_id") ?? "";
  if (url.pathname === "/auth/v1/user") return circles[token] ? json({ id: token }) : json({ message: "bad token" }, 401);
  if (table === "profiles") return json({ name: "Ann" });
  if (table === "awards") return json(awards.filter((a) => user === `eq.${a.user_id}` && q.get("kind")!.slice(4, -1).split(",").includes(a.kind) && a.earned_at >= q.get("earned_at")!.slice(4)));
  if (table === "circle_members") return json(user.startsWith("eq.") ? [{ circle_id: circles[user.slice(3)] }] : Object.keys(circles).filter((u) => `eq.${circles[u]}` === q.get("circle_id") && `neq.${u}` !== user).map((user_id) => ({ user_id })));
  throw new Error(`unexpected ${url.pathname}`);
}
beforeEach(() => {
  awards = []; sent.mockClear();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://db.test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
  vi.stubGlobal("fetch", vi.fn(supabase));
});
const tell = async (who: string, id: string) => (await (await import("./route")).POST(new Request("http://app.test/api/notify", { method: "POST", body: JSON.stringify({ kind: "charm", id }), headers: { Authorization: `Bearer ${who}` } }))).status;

it("tells the rest of the circle about a charm just earned", async () => {
  awards = [{ user_id: "ann", kind: "rainbow", earned_at: now() }];
  expect(await tell("ann", "rainbow")).toBe(204);
  expect(sent).toHaveBeenCalledExactlyOnceWith(["bea", "cat"], expect.objectContaining({ title: "Ann earned a charm ✨", body: "One whole week: close 7 days in a row. Send a cheer!" }));
});
it("puts several in one notification", async () => {
  awards = ["sprout", "sun"].map((kind) => ({ user_id: "ann", kind, earned_at: now() }));
  await tell("ann", "sprout,sun");
  expect(sent).toHaveBeenCalledExactlyOnceWith(["bea", "cat"], expect.objectContaining({ title: "Ann earned 2 charms ✨", body: "First petal, First full day. Send a cheer!" }));
});
it("stays quiet for charms not earned, earned long ago, or made up", async () => {
  awards = [{ user_id: "ann", kind: "crown", earned_at: old }];
  expect(await tell("ann", "crown")).toBe(409);
  expect(await tell("bea", "crown")).toBe(409);
  expect(await tell("ann", "hacker")).toBe(400);
  expect(await tell("nobody", "crown")).toBe(401);
  expect(sent).not.toHaveBeenCalled();
});
