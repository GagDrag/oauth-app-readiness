// Small helpers for guide text and URLs, shared by the pages and the copy formats.

/** Collapses every run of whitespace, newlines included, so guide text cannot start a line of its own. */
export const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();
export const isHttp = (url: string) => /^https?:\/\/\S+$/i.test(url);
export const isFootnote = (url: string) => /^#fn-[\w-]+$/.test(url);
/** The line under a guide's sources; empty when the guide names no official sites. */
export const officialSites = (domains: string[]) => (domains.length ? `Official sites for this guide: ${domains.join(', ')}` : '');
/** The host name to show for a link; the URL itself when it does not parse. */
export const hostOf = (url: string) => (URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, '') : url);
