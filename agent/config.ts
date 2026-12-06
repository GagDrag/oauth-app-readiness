// Pinned models, tool versions, beta headers and prices. Change them here and nowhere else (spec section 6).

export const MODELS = {
  research: 'claude-sonnet-5-5',
  writer: 'claude-sonnet-5-5',
  verifier: 'claude-haiku-5-5',
  judge: 'claude-sonnet-5-5', // eval key-fact judge: 0 of 65 flips between two judgings, against 6 on Haiku 5.5 (T16 round 3)
} as const;

export const TOOLS = {
  web_search: 'web_search_20260318',
  web_fetch: 'web_fetch_20260318',
} as const;

export const BETAS = {
  thinking_updates: 'thinking-display-updates-2026-08-18',
  fallback: 'server-side-fallback-2026-07-01',
  task_budget: 'task-budgets-2026-03-13',
} as const;

// Per research call; a run makes two in parallel (provider rules, Composio's side), each with this budget.
export const RESEARCH = {
  effort: 'medium',
  search_max_uses: 5,
  fetch_max_uses: 6,
  fetch_max_content_tokens: 6000,
  task_budget_tokens: 80_000,
  max_resumes: 3, // pause_turn
  // Both web tools. Without it the model reads results inside code execution and cites nothing (0 of 155 claim lines, docs/measurements/t00.md).
  allowed_callers: ['direct'],
} as const;

// USD per million tokens (claude-api reference, cached 2026-11-03). cache_write = 5-minute TTL = 1.25 x input.
// Haiku 5.5 prices hold for prompts up to 100K tokens; our verifier prompts stay far below that.
export const PRICES: Record<string, { input: number; output: number; cache_read: number; cache_write: number }> = {
  'claude-sonnet-5-5': { input: 2, output: 10, cache_read: 0.1, cache_write: 2.5 },
  'claude-haiku-5-5': { input: 0.1, output: 0.5, cache_read: 0.01, cache_write: 0.125 },
};
export const USD_PER_SEARCH = 0.01;

export type Usage = {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
};

export function costUsd(model: string, usage: Usage, searches = 0): number {
  const p = PRICES[model];
  if (!p) throw new Error(`no price for ${model}`);
  const mtok =
    usage.input_tokens * p.input +
    usage.output_tokens * p.output +
    (usage.cache_read_input_tokens ?? 0) * p.cache_read +
    (usage.cache_creation_input_tokens ?? 0) * p.cache_write;
  return mtok / 1_000_000 + searches * USD_PER_SEARCH;
}
