import type { Metadata } from "next";
import { App } from "@/components/app";
import { APP_NAME } from "@/lib/config";

type Props = { params: Promise<{ code: string }> };
const codeOf = async (p: Props) => (await p.params).code.slice(0, 16).toUpperCase().replace(/[^A-Z0-9]/g, "");

export async function generateMetadata(p: Props): Promise<Metadata> {
  return { title: `Join a circle on ${APP_NAME}`, description: "You're invited to share daily goals together.", manifest: `/manifest.webmanifest?invite=${await codeOf(p)}` };
}

export default async function Join(p: Props) {
  return <App invite={await codeOf(p)} />;
}
