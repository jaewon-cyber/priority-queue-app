import { createClient } from '@supabase/supabase-js';

let supabase = null;

export function getDb() {
  if (supabase) return supabase;
  
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY;
  
  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Missing Supabase environment variables! Ensure SUPABASE_URL and SUPABASE_ANON_KEY are set in .env.local");
  }
  
  supabase = createClient(supabaseUrl, supabaseKey);
  return supabase;
}
