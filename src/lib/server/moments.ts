import "server-only";
import { randomUUID } from "node:crypto";
import type { Moment, MomentDraft } from "../types";
import { admin } from "./admin";

/** Photos of the day. The bucket is private: pictures only open through signed addresses that expire. */
const BUCKET = "moments";
export const MAX_MOMENT = 2_000_000;
const WEEK = 7 * 86400;
const COLS = "id, user_id, day, file, goal, caption, created_at";

const store = () => admin().storage.from(BUCKET);
const pathOf = (m: { user_id: string; file: string }) => `${m.user_id}/${m.file}.jpg`;

export async function circleOf(user: string) {
  const { data } = await admin().from("circle_members").select("circle_id").eq("user_id", user).maybeSingle();
  return (data?.circle_id as string | undefined) ?? null;
}

/** Stores the picture, then points the day at it. Swapping a photo clears the reactions the old one had. */
export async function saveMoment(user: string, circle: string, draft: MomentDraft, jpeg: ArrayBuffer): Promise<{ moment: Moment; isNew: boolean }> {
  const db = admin(), file = randomUUID(), path = pathOf({ user_id: user, file });
  const { data: old, error: missing } = await db.from("moments").select("id, user_id, file").eq("user_id", user).eq("day", draft.day).maybeSingle();
  if (missing) throw missing;
  const put = () => store().upload(path, jpeg, { contentType: "image/jpeg", cacheControl: "604800" });
  let { error } = await put();
  if (error) {
    // The first photo ever: make the private place for them, then try once more.
    await db.storage.createBucket(BUCKET, { public: false, fileSizeLimit: MAX_MOMENT, allowedMimeTypes: ["image/jpeg"] });
    ({ error } = await put());
  }
  if (error) throw error;
  const { data, error: unsaved } = await db.from("moments")
    .upsert({ ...draft, user_id: user, circle_id: circle, file, created_at: new Date().toISOString() }, { onConflict: "user_id,day" }).select(COLS).single();
  if (unsaved) { await store().remove([path]); throw unsaved; }
  if (old) {
    await db.from("moment_reactions").delete().eq("moment_id", old.id);
    await store().remove([pathOf(old as { user_id: string; file: string })]);
  }
  return { moment: data as Moment, isNew: !old };
}

/** Addresses for the photos asked for, leaving out any that aren’t from this circle. */
export async function momentUrls(circle: string, files: string[]): Promise<Record<string, string>> {
  const { data, error } = await admin().from("moments").select("user_id, file").eq("circle_id", circle).in("file", files);
  if (error) throw error;
  if (!data.length) return {};
  const { data: signed, error: failed } = await store().createSignedUrls(data.map((m) => pathOf(m as { user_id: string; file: string })), WEEK);
  if (failed) throw failed;
  return Object.fromEntries(signed.flatMap((s, i) => (s.signedUrl ? [[data[i].file as string, s.signedUrl]] : [])));
}

export async function removeMoment(user: string, id: string) {
  const { data, error } = await admin().from("moments").delete().eq("id", id).eq("user_id", user).select("user_id, file").maybeSingle();
  if (error) throw error;
  if (data) await store().remove([pathOf(data as { user_id: string; file: string })]);
}

/** Every photo of the day someone has added. Their records go with the account itself. */
export async function removeMoments(user: string) {
  for (;;) {
    const { data, error } = await store().list(user, { limit: 100 });
    if (error && !/not found/i.test(error.message)) throw error;
    const files = (data ?? []).filter((f) => f.id).map((f) => `${user}/${f.name}`);
    if (!files.length) return;
    const { error: stuck } = await store().remove(files);
    if (stuck) throw stuck;
  }
}
