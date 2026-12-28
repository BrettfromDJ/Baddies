import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import { APP_URL, VAPID_KEY } from "../config";
import { admin } from "./admin";

export interface Push { title: string; body: string; url: string; tag: string }

/** People supply these addresses, so only contact the real push services. */
const SERVICES = [/^fcm\.googleapis\.com$/, /\.push\.apple\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];

/** What happened, so a test can say exactly where it stopped. */
export interface PushResult { devices: number; sent: number; problem: string }

export async function pushTo(userIds: string[], push: Push): Promise<PushResult> {
  const result: PushResult = { devices: 0, sent: 0, problem: "" };
  const secret = process.env.VAPID_PRIVATE_KEY?.trim();
  if (!userIds.length) return result;
  if (!secret || !VAPID_KEY) return { ...result, problem: "push key missing" };
  setVapidDetails(APP_URL, VAPID_KEY, secret);
  const db = admin();
  const { data, error } = await db.from("push_subscriptions").select("endpoint, p256dh, auth").in("user_id", userIds);
  if (error) return { ...result, problem: `database ${error.code}` };
  result.devices = data.length;
  await Promise.all(
    data.map(async (s) => {
      if (!SERVICES.some((r) => r.test(new URL(s.endpoint).hostname))) { result.problem = "unknown push service"; return; }
      try {
        await sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify(push), { TTL: 6 * 3600, timeout: 8000 },
        );
        result.sent++;
      } catch (e) {
        const { statusCode: code, body } = e as { statusCode?: number; body?: string };
        result.problem = code ? `push service ${code} ${String(body ?? "").slice(0, 80)}`.trim() : `send ${(e as Error).message.slice(0, 80)}`;
        // The app was removed from that phone, so forget it.
        if (code === 404 || code === 410) await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
        else console.error("push failed", code ?? (e as Error).message);
      }
    }),
  );
  return result;
}
