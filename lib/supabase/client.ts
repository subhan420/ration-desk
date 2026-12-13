import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseConfig } from "./config";

export function createClient() {
  const config = getSupabaseConfig();
  if (!config) throw new Error("Supabase is not configured. Copy .env.example to .env.local and add your project URL and publishable key.");
  return createBrowserClient(config.url, config.key);
}
