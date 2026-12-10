import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isConfigured = Boolean(url && key);

export const supabase = createClient(url || "https://missing.supabase.co", key || "missing", {
  auth: {
    persistSession: true, // keep the login on this device
    autoRefreshToken: true, // silently renew it in the background
    detectSessionInUrl: false,
    storageKey: "rotems-posts-auth",
  },
});

export const BUCKET = "photos";
