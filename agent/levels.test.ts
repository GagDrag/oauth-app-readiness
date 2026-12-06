import { describe, expect, it } from 'vitest';
import { aboutComposio, isOfficial, levelOf, officialDomains, weakest } from './levels';

const cite = (url: string, cited_text = 'a short exact quote') => ({ url, cited_text });

describe('levelOf', () => {
  const slack = ['slack.com', 'docs.slack.dev', 'api.slack.com'];

  it('gives docs to an official host with a quote', () => {
    expect(levelOf([cite('https://docs.slack.dev/distribution/')], slack)).toBe('docs');
    expect(levelOf([cite('https://api.slack.com/methods')], slack)).toBe('docs');
  });

  it('gives community to an official host without a quote', () => {
    expect(levelOf([cite('https://docs.slack.dev/distribution/', '  ')], slack)).toBe('community');
  });

  it('gives community to a host that is not official', () => {
    expect(levelOf([cite('https://someblog.example.com/slack-review')], slack)).toBe('community');
  });

  it('keeps known community hosts community even when DOMAINS lists them', () => {
    const listed = ['github.com', 'reddit.com', 'stackoverflow.com', 'medium.com', 'dev.to', 'news.ycombinator.com'];
    for (const url of [
      'https://github.com/slackapi/bolt-js/issues/123',
      'https://github.com/slackapi/bolt-js/discussions/9',
      'https://www.reddit.com/r/Slack/comments/abc',
      'https://stackoverflow.com/questions/1/slack-oauth',
      'https://medium.com/@someone/slack-apps',
      'https://someone.medium.com/slack-apps',
      'https://dev.to/someone/slack',
      'https://news.ycombinator.com/item?id=1',
    ]) {
      expect(levelOf([cite(url)], listed), url).toBe('community');
      expect(isOfficial(url, listed), url).toBe(false);
    }
  });

  it('treats docs.github.com as official for GitHub', () => {
    expect(levelOf([cite('https://docs.github.com/en/apps/oauth-apps')], ['github.com'])).toBe('docs');
  });

  it('never treats GitHub user content as official, even with github.com in DOMAINS', () => {
    for (const url of [
      'https://gist.github.com/x/abc',
      'https://github.com/randomuser/slack-tips/blob/main/README.md',
      'https://github.com/a/b/pull/3',
      'https://github.com/a/b/wiki/Review',
      'https://github.com/slackapi',
      'https://raw.githubusercontent.com/a/b/main/README.md',
      'https://someone.github.io/slack-guide',
    ]) {
      expect(levelOf([cite(url)], ['github.com', 'github.io', 'githubusercontent.com']), url).toBe('community');
    }
  });

  it('ignores public suffixes and shared hosting in DOMAINS', () => {
    const listed = ['co.uk', 'github.io', 'vercel.app', 'netlify.app', 'pages.dev', 'blogspot.com', 'com.au', 'uk', 'reddit.com'];
    for (const url of ['https://randomblog.co.uk/x', 'https://anyone.github.io/x', 'https://a.vercel.app/x', 'https://b.netlify.app/x', 'https://c.pages.dev/x', 'https://d.blogspot.com/x', 'https://shop.com.au/x']) {
      expect(levelOf([cite(url)], listed), url).toBe('community');
    }
    expect(officialDomains([...listed, 'slack.com', 'Docs.Slack.dev'])).toEqual(['slack.com', 'docs.slack.dev']);
  });

  it('treats only docs.composio.dev and composio.dev/auth as official, and only for claims about Composio', () => {
    const docsPage = [cite('https://docs.composio.dev/toolkits/slack.md')];
    expect(levelOf(docsPage, [], true)).toBe('docs');
    expect(levelOf([cite('https://composio.dev/auth/slack')], [], true)).toBe('docs');
    expect(levelOf([cite('https://composio.dev/blog/slack-review-takes-2-days')], ['composio.dev'], true)).toBe('community');
    expect(levelOf(docsPage, ['docs.composio.dev', 'composio.dev'], false)).toBe('community');
    expect(officialDomains(['docs.composio.dev', 'dashboard.composio.dev', 'slack.com'])).toEqual(['slack.com']);
  });

  it('counts a claim as about Composio when it sits in section composio or names Composio', () => {
    const docsPage = [cite('https://docs.composio.dev/toolkits/slack.md')];
    const level = (section: string, text: string) => levelOf(docsPage, slack, aboutComposio(section, text));
    expect(level('composio', 'The managed app requests channels:history.')).toBe('docs');
    expect(level('gotchas', 'Moving off the COMPOSIO managed app forces every user to reconnect.')).toBe('docs');
    // a provider fact that only cites a Composio page stays community
    expect(level('gotchas', 'Slack review takes up to 10 weeks.')).toBe('community');
    expect(level('summary', 'Slack apps need a review before public use.')).toBe('community');
  });

  it('gives unverified to an uncited claim', () => {
    expect(levelOf([], slack)).toBe('unverified');
  });

  it('takes docs when any citation is official with a quote', () => {
    expect(levelOf([cite('https://reddit.com/r/x'), cite('https://slack.com/terms')], slack)).toBe('docs');
  });

  it('never says tested', () => {
    const all = [[], [cite('https://slack.com/x')], [cite('https://slack.com/x', '')], [cite('https://x.dev/y')]];
    for (const c of all) expect(levelOf(c, slack)).not.toBe('tested');
  });

  it('does not match a look-alike host', () => {
    expect(isOfficial('https://notslack.com/x', ['slack.com'])).toBe(false);
    expect(isOfficial('https://slack.com.evil.io/x', ['slack.com'])).toBe(false);
    expect(isOfficial('not a url', ['slack.com'])).toBe(false);
  });
});

describe('weakest', () => {
  it('takes the weakest level', () => {
    expect(weakest(['docs', 'community'])).toBe('community');
    expect(weakest(['docs', 'unverified', 'docs'])).toBe('unverified');
    expect(weakest(['docs'])).toBe('docs');
    expect(weakest([])).toBe('unverified');
  });
});
