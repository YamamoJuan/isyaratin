import makeFixtures from "./fixtures";
import { startSupabase } from "./supabase";

export default async function setup() {
  makeFixtures();
  const supabase = await startSupabase();
  return supabase.close;
}
