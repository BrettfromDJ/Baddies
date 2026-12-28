/** The one place the app's name lives. */
export const APP_NAME = "Baddies";
export const TAGLINE = "Good days, kept together.";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
export const IS_DEMO = !SUPABASE_URL || !SUPABASE_KEY;
