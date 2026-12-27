// Demo mode, whatever .env.local says: Next.js never overrides a variable that is already set, also not an empty one.
import { createRequire } from "node:module";

process.env.NEXT_PUBLIC_SUPABASE_URL = "";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "";
// Its own folder, so it can run next to `npm run dev`.
process.env.NEXT_DIST_DIR ||= ".next-e2e/demo-dev";
process.argv.splice(2, 0, "dev");
createRequire(import.meta.url)("next/dist/bin/next");
