import { APP_NAME, IS_DEMO, VAPID_KEY } from "./config";
import { api, useApp } from "./store";

export const isInstalled = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

interface InstallPrompt extends Event { prompt(): Promise<void> }
let installPrompt: InstallPrompt | null = null;
export const canPromptInstall = () => installPrompt !== null;
export async function promptInstall() { await installPrompt?.prompt(); installPrompt = null; }
export function listenForInstall() {
  const f = (e: Event) => { e.preventDefault(); installPrompt = e as InstallPrompt; };
  addEventListener("beforeinstallprompt", f);
  return () => removeEventListener("beforeinstallprompt", f);
}

export type PushState = "on" | "off" | "blocked" | "needsInstall" | "unsupported";
export async function pushState(): Promise<PushState> {
  if (!("PushManager" in window) || !("serviceWorker" in navigator)) return isIOS() && !isInstalled() ? "needsInstall" : "unsupported";
  if (Notification.permission === "denied") return "blocked";
  const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
  return sub && Notification.permission === "granted" ? "on" : "off";
}

/** Must be called from a tap, or phones refuse to ask. */
export async function turnOnPush(): Promise<PushState> {
  if (IS_DEMO || !VAPID_KEY) throw new Error("not set up");
  if ((await Notification.requestPermission()) !== "granted") return pushState();
  const reg = await navigator.serviceWorker.ready;
  const subscribe = () => reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: VAPID_KEY });
  const sub = await subscribe().catch(async () => {
    // A leftover registration made with an older key blocks a new one. Clear it and try once more.
    await (await reg.pushManager.getSubscription())?.unsubscribe();
    return subscribe();
  });
  const { keys } = sub.toJSON();
  await api().savePush({ endpoint: sub.endpoint, p256dh: keys!.p256dh, auth: keys!.auth });
  return "on";
}

export async function shareInvite() {
  const { circle, say } = useApp.getState();
  const url = `${location.origin}/join/${circle!.invite_code}`;
  const text = `Join ${circle!.name} on ${APP_NAME}. Our code is ${circle!.invite_code}.`;
  if (navigator.share) {
    try { return await navigator.share({ text, url }); } catch (e) { if ((e as Error).name === "AbortError") return; }
  }
  try { await navigator.clipboard.writeText(`${text} ${url}`); say("Invite copied. Paste it in a text."); } catch { say(`Your invite code is ${circle!.invite_code}`); }
}
