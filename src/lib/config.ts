/** The one place the app's name lives. */
export const APP_NAME = "Bloom Society";
/** Where the app lives. Push services use it to know who is sending. */
export const APP_URL = "https://www.bloomsociety.app";
export const TAGLINE = "Small goals, shared daily.";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
/** Supabase calls this the publishable key now, and the anon key before. Either name works. */
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
export const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
export const IS_DEMO = !SUPABASE_URL || !SUPABASE_KEY;
