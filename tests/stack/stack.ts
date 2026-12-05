/**
 * LOCAL TEST STACK. A disposable, Supabase-compatible backend for tests:
 *   - Postgres (local binaries) with tests/stack/shim.sql + every migration + seed.sql
 *   - PostgREST (the same API server Supabase uses) behind a small gateway at /rest/v1
 *   - a minimal /auth/v1/user endpoint that verifies the test JWTs
 *
 * Nothing here talks to the production Supabase project or the live n8n.
 * Run on its own:  npx tsx tests/stack/stack.ts   (Ctrl+C to stop)
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { createHmac } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, chmodSync } from "node:fs";
import { createServer, request as httpRequest, type Server } from "node:http";
import { join, resolve } from "node:path";
import pg from "pg";

const ROOT = resolve(__dirname, "../..");
const WORK = process.env.STACK_DIR ?? "/tmp/skillsathi-stack";
const PG_PORT = Number(process.env.STACK_PG_PORT ?? 54329);
const PGRST_PORT = Number(process.env.STACK_PGRST_PORT ?? 54330);
export const GATEWAY_PORT = Number(process.env.STACK_GATEWAY_PORT ?? 54321);
export const JWT_SECRET = "local-test-stack-secret-not-for-production-0123456789";
export const SUPABASE_URL = `http://127.0.0.1:${GATEWAY_PORT}`;
export const DB_URL = `postgres://postgres@127.0.0.1:${PG_PORT}/skillsathi`;

const b64u = (b: Buffer | string) => Buffer.from(b).toString("base64url");
export function signJwt(claims: Record<string, unknown>, expiresInSec = 3600): string {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64u(JSON.stringify({ iat: now, exp: now + expiresInSec, ...claims }));
  const sig = createHmac("sha256", JWT_SECRET).update(`${head}.${body}`).digest("base64url");
  return `${head}.${body}.${sig}`;
}
export function verifyJwt(token: string): Record<string, unknown> | null {
  const [h, b, s] = token.split(".");
  if (!h || !b || !s) return null;
  const want = createHmac("sha256", JWT_SECRET).update(`${h}.${b}`).digest("base64url");
  if (want !== s) return null;
  const claims = JSON.parse(Buffer.from(b, "base64url").toString());
  if (typeof claims.exp === "number" && claims.exp < Date.now() / 1000) return null;
  return claims;
}
export const ANON_KEY = signJwt({ role: "anon" }, 3600 * 24 * 365);
export const SERVICE_KEY = signJwt({ role: "service_role" }, 3600 * 24 * 365);

const isRoot = process.getuid?.() === 0;
const PG_BIN = ["/usr/lib/postgresql/17/bin", "/usr/lib/postgresql/16/bin", "/usr/lib/postgresql/15/bin"].find((d) => existsSync(join(d, "postgres")));

function asPg(cmd: string, args: string[]) {
  const full = join(PG_BIN!, cmd);
  return isRoot ? spawnSync("runuser", ["-u", "postgres", "--", full, ...args], { encoding: "utf8" }) : spawnSync(full, args, { encoding: "utf8" });
}

function postgrestBinary(): string {
  const local = join(__dirname, "bin", "postgrest");
  if (existsSync(local)) return local;
  // CI: download the official static binary from GitHub releases.
  mkdirSync(join(__dirname, "bin"), { recursive: true });
  const url = "https://github.com/PostgREST/postgrest/releases/download/v12.2.3/postgrest-v12.2.3-linux-static-x64.tar.xz";
  const r = spawnSync("bash", ["-c", `curl -sSL "${url}" | tar xJ -C "${join(__dirname, "bin")}"`], { encoding: "utf8" });
  if (r.status !== 0 || !existsSync(local)) throw new Error("Could not download PostgREST: " + r.stderr);
  chmodSync(local, 0o755);
  return local;
}

let pgrst: ChildProcess | null = null;
let gateway: Server | null = null;
let pool: pg.Pool | null = null;

export function db(): pg.Pool {
  if (!pool) pool = new pg.Pool({ connectionString: DB_URL, max: 20 });
  return pool;
}

async function waitFor(check: () => Promise<boolean>, what: string, ms = 20000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check().catch(() => false)) return;
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for ${what}`);
}

/** Starts a fresh stack: new database, all migrations, seed, PostgREST and gateway. */
export async function startStack(): Promise<void> {
  if (!PG_BIN) throw new Error("Postgres binaries not found (looked in /usr/lib/postgresql/{17,16,15}/bin)");
  await stopStack();
  const data = join(WORK, "pg");
  rmSync(WORK, { recursive: true, force: true });
  mkdirSync(data, { recursive: true });
  if (isRoot) spawnSync("chown", ["-R", "postgres", WORK]);

  let r = asPg("initdb", ["-D", data, "-U", "postgres", "--auth=trust", "-E", "UTF8", "--locale=C.UTF-8"]);
  if (r.status !== 0) throw new Error("initdb failed: " + r.stderr);
  r = asPg("pg_ctl", ["-D", data, "-l", join(WORK, "pg.log"), "-w", "-o", `-p ${PG_PORT} -k ${WORK} -c listen_addresses=127.0.0.1 -c max_connections=100`, "start"]);
  if (r.status !== 0) throw new Error("postgres start failed: " + r.stderr + r.stdout);

  const boot = new pg.Client({ connectionString: `postgres://postgres@127.0.0.1:${PG_PORT}/postgres` });
  await boot.connect();
  await boot.query("create database skillsathi");
  await boot.end();

  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  await c.query(readFileSync(join(__dirname, "shim.sql"), "utf8"));
  const migDir = join(ROOT, "supabase", "migrations");
  for (const f of readdirSync(migDir).filter((x) => x.endsWith(".sql")).sort()) {
    try {
      // pg_cron / pg_net are Supabase-hosted extensions; shim.sql provides a cron stub instead.
      const sql = readFileSync(join(migDir, f), "utf8").replace(/create extension if not exists (pg_cron|pg_net)[^;]*;/gi, "-- (local stack) skipped: $&");
      await c.query(sql);
    } catch (e) {
      throw new Error(`Migration ${f} failed: ${(e as Error).message}`);
    }
  }
  await c.query(readFileSync(join(ROOT, "supabase", "seed.sql"), "utf8"));
  await c.end();

  pgrst = spawn(postgrestBinary(), [], {
    env: {
      ...(process.env as Record<string, string>),
      PGRST_DB_URI: `postgres://authenticator:authenticator@127.0.0.1:${PG_PORT}/skillsathi`,
      PGRST_DB_SCHEMAS: "public",
      PGRST_DB_ANON_ROLE: "anon",
      PGRST_JWT_SECRET: JWT_SECRET,
      PGRST_SERVER_PORT: String(PGRST_PORT),
      PGRST_SERVER_HOST: "127.0.0.1",
      PGRST_DB_POOL: "20",
      PGRST_LOG_LEVEL: "error",
    } as unknown as NodeJS.ProcessEnv,
    stdio: ["ignore", "ignore", "ignore"],
  });
  await waitFor(async () => (await fetch(`http://127.0.0.1:${PGRST_PORT}/`)).ok, "PostgREST");

  gateway = createServer(async (req, res) => {
    const url = req.url ?? "/";
    // Browsers call Supabase from the app's origin, so answer CORS like Supabase does.
    res.setHeader("Access-Control-Allow-Origin", req.headers.origin ?? "*");
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", req.headers["access-control-request-headers"] ?? "authorization,apikey,content-type,x-client-info,prefer,accept-profile,content-profile,range");
    res.setHeader("Access-Control-Expose-Headers", "content-range,range");
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      return res.end();
    }
    if (url.startsWith("/auth/v1/user")) {
      const tok = (req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
      const claims = verifyJwt(tok);
      if (!claims?.sub) {
        res.writeHead(401, { "content-type": "application/json" });
        return res.end(JSON.stringify({ code: 401, msg: "invalid JWT" }));
      }
      const { rows } = await db().query("select id, email, email_confirmed_at, created_at from auth.users where id = $1", [claims.sub]);
      if (!rows[0]) {
        res.writeHead(404, { "content-type": "application/json" });
        return res.end(JSON.stringify({ code: 404, msg: "User not found" }));
      }
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ ...rows[0], aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {} }));
    }
    if (url.startsWith("/rest/v1")) {
      const headers: Record<string, string | string[] | undefined> = { ...req.headers, host: `127.0.0.1:${PGRST_PORT}` };
      delete headers.apikey;
      const up = httpRequest({ host: "127.0.0.1", port: PGRST_PORT, path: url.slice("/rest/v1".length) || "/", method: req.method, headers }, (ur) => {
        res.writeHead(ur.statusCode ?? 502, ur.headers);
        ur.pipe(res);
      });
      up.on("error", (e) => {
        res.writeHead(502);
        res.end(String(e));
      });
      return req.pipe(up);
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise<void>((ok) => gateway!.listen(GATEWAY_PORT, "127.0.0.1", ok));
}

export async function stopStack(): Promise<void> {
  if (pool) {
    await pool.end().catch(() => {});
    pool = null;
  }
  if (gateway) {
    await new Promise((ok) => gateway!.close(ok));
    gateway = null;
  }
  if (pgrst) {
    pgrst.kill("SIGTERM");
    pgrst = null;
  }
  const data = join(WORK, "pg");
  if (existsSync(join(data, "postmaster.pid"))) asPg("pg_ctl", ["-D", data, "-m", "immediate", "stop"]);
}

/** Creates a verified learner (profile + stats rows come from the real triggers). */
export async function createUser(email: string, opts: { plan?: "free" | "premium"; admin?: boolean; confirmed?: boolean } = {}) {
  const { rows } = await db().query(
    "insert into auth.users (email, email_confirmed_at, raw_user_meta_data) values ($1, $2, $3) returning id",
    [email, opts.confirmed === false ? null : new Date(), { full_name: email.split("@")[0] }],
  );
  const id = rows[0].id as string;
  if (opts.plan || opts.admin) await db().query("update public.profiles set plan = coalesce($2, plan), is_admin = coalesce($3, is_admin) where id = $1", [id, opts.plan ?? null, opts.admin ?? null]);
  const token = signJwt({ sub: id, role: "authenticated", email, aud: "authenticated" });
  return { id, email, token };
}

if (require.main === module) {
  startStack()
    .then(() => {
      console.log(`Stack ready.\n  NEXT_PUBLIC_SUPABASE_URL=${SUPABASE_URL}\n  NEXT_PUBLIC_SUPABASE_ANON_KEY=${ANON_KEY}\n  SUPABASE_SERVICE_ROLE_KEY=${SERVICE_KEY}\n  DB=${DB_URL}`);
      process.on("SIGINT", () => stopStack().then(() => process.exit(0)));
    })
    .catch(async (e) => {
      console.error(e);
      await stopStack();
      process.exit(1);
    });
}
