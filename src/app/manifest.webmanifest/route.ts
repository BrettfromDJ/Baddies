import { APP_NAME, TAGLINE } from "@/lib/config";

/** Describes the home screen app. An iPhone's home screen app can't see what Safari saved, so an invite has to travel in the address it opens. */
export function GET(req: Request) {
  const invite = new URL(req.url).searchParams.get("invite") ?? "";
  return Response.json({
    id: "/", name: APP_NAME, short_name: APP_NAME, description: TAGLINE,
    start_url: /^[A-Z0-9]{8}$/.test(invite) ? `/join/${invite}` : "/", scope: "/", display: "standalone", orientation: "portrait",
    background_color: "#ffffff", theme_color: "#ffffff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }, { headers: { "Content-Type": "application/manifest+json" } });
}
