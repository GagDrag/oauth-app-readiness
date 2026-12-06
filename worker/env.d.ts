// Secrets that can be missing: wrangler types only sees what .dev.vars held. Without them POST /api/generate refuses (fails closed).
interface __BaseEnv_Env {
  TURNSTILE_SECRET?: string;
  IP_SALT?: string;
  RUN_FN_URL?: string; // the agent function, e.g. https://<project>.vercel.app/api/run (ADR 0011)
  RUN_SECRET?: string; // shared with the agent function
  MEASURE_TOKEN?: string; // TEMPORARY: the measure route
}
