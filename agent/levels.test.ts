import { describe, expect, it } from 'vitest';
import { isOfficial, levelOf, weakest } from './levels';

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
