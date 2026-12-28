import { createECDH } from "node:crypto";
import type { NextConfig } from "next";

/** Phones need the public half of the push key, so work it out here and only the private half has to be saved. */
function pushPublicKey() {
  const secret = Buffer.from(process.env.VAPID_PRIVATE_KEY?.trim() ?? "", "base64url");
  if (secret.length !== 32) return "";
  const pair = createECDH("prime256v1");
  pair.setPrivateKey(secret);
  return pair.getPublicKey().toString("base64url");
}

const config: NextConfig = {
  env: { NEXT_PUBLIC_VAPID_PUBLIC_KEY: pushPublicKey() },
  poweredByHeader: false,
  devIndicators: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    ];
  },
};
export default config;
