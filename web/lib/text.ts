// Small helpers for guide text and URLs, shared by the pages and the copy formats.

/** Collapses every run of whitespace, newlines included, so guide text cannot start a line of its own. */
export const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();
export const isHttp = (url: string) => /^https?:\/\/\S+$/i.test(url);
export const isFootnote = (url: string) => /^#fn-[\w-]+$/.test(url);
/**
 * A source quote as a reader should see it: Markdown marks, images, image file names and link targets removed, one line.
 * Only for display: the stored quote stays as the page had it, because the verifier finds it on the page by its exact text.
 */
export const quoteText = (q: string) =>
  oneLine(
    q
      .replace(/\)\[/g, ') [') // adjacent links stay apart ("Home Get Started", not "HomeGet Started")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ') // images
      .replace(/\[([^\]]*)\]\([^)\s]*\)?/g, '$1') // links keep their text, also when the quote cuts the target (twice: a link around an image)
      .replace(/\[([^\]]*)\]\([^)\s]*\)?/g, '$1')
      .replace(/\]\([^)\s]*\)/g, '') // a link target left over from a cut quote
      .replace(/\S+\.(png|jpe?g|gif|svg|webp|ico)\b\S*/gi, ' ') // image file names and URLs
      .replace(/^[ \t]*>[ \t>]*/gm, '') // block quote marks
      .replace(/^[ \t]*(?:[-*+]|\d+\.)?[ \t]*\[[ xX]?\][ \t]*/gm, '') // task boxes "- [ ]"
      .replace(/^[ \t]*#{1,6}[ \t]*|(^|\s)#{2,6}(?=\s)/gm, '$1') // heading marks, also inside a flattened list
      .replace(/^[ \t]*(?:-{3,}|\*{3,}|`{3,}\w*)[ \t]*$/gm, '') // rules and code fences
      .replace(/^[ \t]*[-*+][ \t]+/gm, '') // list bullets
      .replace(/\*\*|`/g, '') // bold and code marks
      .replace(/(?<![_\w])__(?![a-z][a-z0-9]*__)([^_\s][^_]*?)__(?![_\w])/g, '$1') // __bold__, not a placeholder (client_id=___) or a code name (__name__)
      .replace(/(^|[\s(])(?:\*|_(?!_))(?=\S)|(?<=\S)(?:\*|(?<!_)_)(?=[\s).,;:!?]|$)/g, '$1'), // italics
  );
/** The line under a guide's sources; empty when the guide names no official sites. */
export const officialSites = (domains: string[]) => (domains.length ? `Official sites for this guide: ${domains.join(', ')}` : '');
/** The first sentence of a text when it has at most `max` characters, else '': the verdict card shows a whole sentence or
 * none (with a link to the full text below), never one cut short. A sentence ends at . ! or ? before a space and a capital,
 * a digit or a quote, or at the end of the text. */
export function firstSentence(text: string, max: number): string {
  const s = oneLine(text).match(/^.*?[.!?](?=\s+["'(A-Z0-9]|$)/)?.[0] ?? oneLine(text);
  return s.length <= max ? s : '';
}
/** The host name to show for a link; the URL itself when it does not parse. */
export const hostOf = (url: string) => (URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, '') : url);
