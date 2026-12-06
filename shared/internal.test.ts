import { describe, expect, it } from 'vitest';
import { readCapped, sameSecret } from './internal';

describe('sameSecret', () => {
  it('accepts only the exact secret', () => {
    expect(sameSecret('s3cret-value', 's3cret-value')).toBe(true);
    for (const given of [null, '', 's3cret-valu', 's3cret-value ', 'S3cret-value', 's3cret-valuf']) expect(sameSecret(given, 's3cret-value')).toBe(false);
  });
  it('never accepts anything when the secret is empty', () => {
    expect(sameSecret('', '')).toBe(false);
  });
});

describe('readCapped', () => {
  const post = (body: string, headers: Record<string, string> = {}) => new Request('https://x.example/', { method: 'POST', body, headers });
  it('reads a body up to the cap and refuses one over it, even without content-length', async () => {
    expect(await readCapped(post('abc'), 3)).toBe('abc');
    expect(await readCapped(post('abcd'), 3)).toBeNull();
    expect(await readCapped(post('ab', { 'content-length': '9999' }), 3)).toBeNull();
  });
});
