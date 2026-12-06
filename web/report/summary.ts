// Pass or fail per criterion of spec section 10, and agreement per field, from data/report.json only.
import type { EvalRow, Report } from '../../shared/report';

export type Outcome = 'agree' | 'partial' | 'disagree';
export type Criterion = { id: string; name: string; need: string; got: string; pass: boolean | null }; // null: not in the report data

/** Exact or stated: agree. Agreed but not exact (a band one apart), or a missing fact: partial. Otherwise disagree. */
export function cellOutcome(r: EvalRow): Outcome {
  if (r.field.startsWith('fact_')) return r.got === 'stated' ? 'agree' : r.got === 'contradicted' ? 'disagree' : 'partial';
  return r.agree ? (r.expected === r.got ? 'agree' : 'partial') : 'disagree';
}

const NOT_IN_DATA = 'Not in the report data';

export function summarize(report: Report) {
  const rows = (pick: (r: EvalRow) => boolean) => report.evals.filter(pick);
  const count = (picked: EvalRow[], need: number, total: number, id: string, name: string): Criterion => {
    const n = picked.filter((r) => r.agree).length;
    return { id, name, need: `at least ${need} of ${total}`, got: picked.length ? `${n} of ${picked.length}` : NOT_IN_DATA, pass: picked.length ? n >= need : null };
  };
  const facts = rows((r) => r.field.startsWith('fact_'));
  const stated = facts.filter((r) => r.got === 'stated').length;
  const contradicted = facts.filter((r) => r.got === 'contradicted').length;
  const none = (id: string, name: string, need: string): Criterion => ({ id, name, need, got: NOT_IN_DATA, pass: null });

  const criteria: Criterion[] = [
    none('finished', 'Runs that finish with a valid guide', '13 of 13'),
    none('tested', '"Tested by us" levels in generated guides', '0'),
    count(rows((r) => r.field === 'difficulty'), 10, 13, 'difficulty', 'Difficulty exact'),
    count(rows((r) => r.field.startsWith('band_')), 33, 39, 'bands', 'Stage bands, same or one apart'),
    {
      id: 'facts',
      name: 'Key facts stated',
      need: 'at least 46 of 65 stated, at most 2 contradicted',
      got: facts.length ? `${stated} of ${facts.length} stated, ${contradicted} contradicted` : NOT_IN_DATA,
      pass: facts.length ? stated >= 46 && contradicted <= 2 : null,
    },
    none('verified_share', 'Median verified share', 'at least 70%'),
    none('cost', 'Median cost per guide', 'at most 0.50 USD'),
    none('time', 'Median time to guide on screen', 'within the measured target'),
  ];
  const pass = criteria.some((c) => c.pass === false) ? false : criteria.some((c) => c.pass === null) ? null : true;

  const fieldNames = [...new Set(report.evals.map((r) => r.field))];
  const fields = fieldNames.map((field) => {
    const outcomes = rows((r) => r.field === field).map(cellOutcome);
    return { field, agree: outcomes.filter((o) => o === 'agree').length, partial: outcomes.filter((o) => o === 'partial').length, disagree: outcomes.filter((o) => o === 'disagree').length };
  });
  const apps = [...new Set(report.evals.map((r) => r.slug))];
  return { criteria, pass, fields, apps };
}
