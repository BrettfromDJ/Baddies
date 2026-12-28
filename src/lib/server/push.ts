import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import { VAPID_KEY } from "../config";
import { admin } from "./admin";

export interface Push { title: string; body: string; url: string; tag: string }

/** People supply these addresses, so only contact the real push services. */
const SERVICES = [/^fcm\.googleapis\.com$/, /\.push\.apple\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];

export async function pushTo(userIds: string[], push: Push) {
  const secret = process.env.VAPID_PRIVATE_KEY;
  if (!userIds.length || !secret || !VAPID_KEY || !process.env.VAPID_SUBJECT) return;
  setVapidDetails(process.env.VAPID_SUBJECT, VAPID_KEY, secret);
  const db = admin();
  const { data } = await db.from("push_subscriptions").select("endpoint, p256dh, auth").in("user_id", userIds);
  await Promise.all(
    (data ?? []).map(async (s) => {
      if (!SERVICES.some((r) => r.test(new URL(s.endpoint).hostname))) return;
      try {
        await sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify(push), { TTL: 6 * 3600, timeout: 8000 },
        );
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        // The app was removed from that phone, so forget it.
        if (code === 404 || code === 410) await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
        else console.error("push failed", code ?? (e as Error).message);
      }
    }),
  );
}
