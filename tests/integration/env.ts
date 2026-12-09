// Runs in the test worker before any test file is imported, so modules that read
// configuration at import time (src/lib/mode.ts, src/config/ai.ts) see the local stack.
import { ANON_KEY, SERVICE_KEY, SUPABASE_URL } from "../stack/stack";

export const MOCK_N8N_PORT = 54340;
export const MOCK_N8N_KEY = "local-test-n8n-key";

process.env.NEXT_PUBLIC_SUPABASE_URL = SUPABASE_URL;
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = ANON_KEY;
process.env.SUPABASE_SERVICE_ROLE_KEY = SERVICE_KEY;
process.env.N8N_GRADE_URL = `http://127.0.0.1:${MOCK_N8N_PORT}/webhook/grade`;
process.env.N8N_API_KEY = MOCK_N8N_KEY;
process.env.N8N_MENTOR_URL = `http://127.0.0.1:${MOCK_N8N_PORT}/webhook/mentor`;
process.env.N8N_FREELANCE_MENTOR_URL = `http://127.0.0.1:${MOCK_N8N_PORT}/webhook/freelance-mentor`;
process.env.N8N_TIMEOUT_MS = "1500";
process.env.AI_BURST_PER_MINUTE = "6";
process.env.AI_GLOBAL_DAILY_CAP = "2000";
