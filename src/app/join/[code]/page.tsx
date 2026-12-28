import type { Metadata } from "next";
import { App } from "@/components/app";
import { APP_NAME } from "@/lib/config";

export const metadata: Metadata = { title: `Join a circle on ${APP_NAME}`, description: "You're invited to share daily goals together." };

export default async function Join({ params }: { params: Promise<{ code: string }> }) {
  return <App invite={(await params).code.slice(0, 16)} />;
}
