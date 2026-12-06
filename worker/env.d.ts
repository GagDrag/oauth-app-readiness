// Secrets that can be missing: wrangler types only sees what .dev.vars held. Without them POST /api/generate refuses (fails closed).
interface __BaseEnv_Env {
  TURNSTILE_SECRET?: string;
  IP_SALT?: string;
}
