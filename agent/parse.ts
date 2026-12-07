// Turns the research call's text blocks and citations into claim rows (spec section 6 step 3).
// Line format: C|<section>|<text>   NF|<section>|<what>|<url>,<url>   DOMAINS|<host>,<host>
import type { ClaimRow } from '../shared/events';

export const SECTIONS = [
  'summary',
  'scopes',
  'own_account',
  'limited',
  'unlimited',
  'traction_gate',
  'composio',
  'cost',
  'listing',
  'customer_approval',
  'steps',
  'requirements',
  'gotchas',
  'upcoming',
  'blockers',
  'agent_can',
] as const;

export type Cite = { url: string; cited_text: string };
export type Parsed =
  | { type: 'claim'; row: ClaimRow }
  | { type: 'not_found'; section: string; what: string; checked: string[] }
  | { type: 'domains'; hosts: string[] };

const isHttp = (s: string) => /^https?:\/\/\S+$/i.test(s);
const section = (s: string) => {
  const k = s.trim().toLowerCase();
  return (SECTIONS as readonly string[]).includes(k) ? k : 'gotchas';
};
const host = (s: string) =>
  s.trim().toLowerCase().replace(/^[a-z]+:\/\//, '').split(/[/?#:]/)[0].replace(/^www\./, '');

/**
 * Feed text blocks in order. The API often sends a line's citations in an empty text block right after it,
 * so a line is only emitted once text of a later line arrives (or at end()).
 */
export class LineParser {
  dropped = 0;
  /** startAt: claims already numbered by an earlier run, so ids stay unique across a retry. */
  constructor(private claims = 0) {}
  private lines: { text: string; cites: Cite[] }[] = [{ text: '', cites: [] }]; // the last one is open

  push(text: string, citations: Cite[]): Parsed[] {
    const out: Parsed[] = [];
    if (!text.trim()) {
      [...this.lines].reverse().find((l) => l.text.trim())?.cites.push(...citations);
      for (let i = 1; i < text.split('\n').length; i++) this.lines.push({ text: '', cites: [] });
      return out;
    }
    // A cited block that only repeats the open claim, is a table row, or follows the claim after a pipe (a fourth
    // field) is the model quoting its source: keep its citation, not its text. A claim's own next sentence is kept.
    const open = this.lines[this.lines.length - 1];
    const squash = (s: string) => s.replace(/\s+/g, ' ').trim();
    // Only after a finished sentence ("...listed." or "...listed.|"): before that the block is the claim's own text.
    const finished = /^\s*(?:[-*]\s+)?C\|[^|]*\|.*\S/i.test(open.text) && /[.!?]\s*\|?\s*$/.test(open.text);
    const quote = () => /\|\s*$/.test(open.text) || text.includes(' | ') || squash(open.text).includes(squash(text));
    if (citations.length && text.trim() && !text.includes('\n') && finished && quote()) {
      open.text = open.text.replace(/\|\s*$/, '');
      open.cites.push(...citations);
      return out;
    }
    text.split('\n').forEach((piece, i) => {
      if (i > 0) this.lines.push({ text: '', cites: [] });
      const line = this.lines[this.lines.length - 1];
      line.text += piece;
      if (piece.trim()) {
        out.push(...this.flush(this.lines.length - 1));
        line.cites.push(...citations);
      }
    });
    return out;
  }

  end(): Parsed[] {
    return this.flush(this.lines.length);
  }

  /** Like end(), but the last line is dropped if it was cut off mid-way (no newline after it). */
  cut(): Parsed[] {
    if (this.lines[this.lines.length - 1].text.trim()) {
      this.lines.pop();
      this.dropped++;
    }
    return this.end();
  }

  get count(): number {
    return this.claims;
  }

  /** Parses and removes the first k lines. */
  private flush(k: number): Parsed[] {
    const out: Parsed[] = [];
    for (const { text, cites } of this.lines.splice(0, k)) {
      const seen = new Set<string>();
      const citations = cites.filter((c) => {
        const key = c.url + '\n' + c.cited_text;
        return !seen.has(key) && seen.add(key);
      });
      // A <cite index="11-4"> tag the model typed as text is not a citation: drop the tags, keep any words between them.
      const parsed = this.parse(text.replace(/<\/?cite\b[^>]*>/gi, '').trim().replace(/^[-*]\s+/, ''), citations);
      if (parsed === 'malformed') this.dropped++;
      else if (parsed) out.push(parsed);
    }
    if (this.lines.length === 0) this.lines.push({ text: '', cites: [] });
    return out;
  }

  private parse(line: string, citations: Cite[]): Parsed | 'malformed' | undefined {
    const [tag, ...rest] = line.split('|');
    switch (tag.trim().toUpperCase()) {
      case 'C': {
        const [sec = '', ...words] = rest;
        // A last field that is empty, or only URLs after a finished sentence, is a source typed as text (not a citation).
        // A URL after "Default redirect URI:" is the fact itself and stays. Split, not a regex: model text must not backtrack.
        // So is a last field of only citation indexes the model typed ("|23-5,23-11", "|7-4:5"): it hides them and never cites the claim.
        const onlyUrls = (f: string) => f.split(/[\s,]+/).filter(Boolean).every(isHttp);
        const onlyIndexes = (f: string) => f.split(',').every((s) => /^\s*\d+-\d+(?::\d+)?\s*$/.test(s));
        const typed = (f: string) => onlyUrls(f) || onlyIndexes(f);
        while (words.length > 1 && (!words[words.length - 1].trim() || (typed(words[words.length - 1]) && /[.!?]\s*$/.test(words[words.length - 2])))) words.pop();
        const text = words.join('|').trim();
        if (!sec.trim() || !text) return 'malformed';
        return { type: 'claim', row: { id: `c${++this.claims}`, section: section(sec), text, citations } };
      }
      case 'NF': {
        const [sec = '', what = '', urls = ''] = rest;
        const checked = urls.split(',').map((u) => u.trim()).filter(isHttp);
        if (!sec.trim() || !what.trim() || checked.length === 0) return 'malformed';
        return { type: 'not_found', section: section(sec), what: what.trim(), checked };
      }
      case 'DOMAINS': {
        const hosts = rest.join(',').split(',').map(host).filter((h) => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h));
        return hosts.length ? { type: 'domains', hosts } : 'malformed';
      }
      default:
        return undefined; // prose between claim lines
    }
  }
}
