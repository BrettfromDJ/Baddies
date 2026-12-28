import "server-only";
import { randomUUID } from "node:crypto";
import { admin } from "./admin";

/** Profile photos. Each person has a folder with at most one file, whose name can't be guessed. */
const BUCKET = "avatars";
export const MAX_PHOTO = 400_000;

const store = () => admin().storage.from(BUCKET);

async function filesOf(user: string): Promise<string[]> {
  const { data, error } = await store().list(user, { sortBy: { column: "created_at", order: "desc" } });
  // Before the first photo there is nowhere to look, which just means nobody has one.
  if (error && !/not found/i.test(error.message)) throw error;
  return (data ?? []).filter((f) => f.id).map((f) => `${user}/${f.name}`);
}

export async function photosOf(users: string[]): Promise<Record<string, string>> {
  const found = await Promise.all(users.map(async (u) => [u, (await filesOf(u))[0]] as const));
  return Object.fromEntries(found.filter(([, path]) => path).map(([u, path]) => [u, store().getPublicUrl(path).data.publicUrl]));
}

export async function savePhoto(user: string, jpeg: ArrayBuffer): Promise<string> {
  const old = await filesOf(user);
  const path = `${user}/${randomUUID()}.jpg`;
  const put = () => store().upload(path, jpeg, { contentType: "image/jpeg", cacheControl: "86400" });
  let { error } = await put();
  if (error) {
    // The first photo ever: make the place for them, then try once more.
    await admin().storage.createBucket(BUCKET, { public: true, fileSizeLimit: MAX_PHOTO, allowedMimeTypes: ["image/jpeg"] });
    ({ error } = await put());
  }
  if (error) throw error;
  if (old.length) await store().remove(old);
  return store().getPublicUrl(path).data.publicUrl;
}

export async function removePhoto(user: string) {
  const old = await filesOf(user);
  if (!old.length) return;
  const { error } = await store().remove(old);
  if (error) throw error;
}
