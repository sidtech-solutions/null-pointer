import { shortHash } from '../display';

describe('shortHash', () => {
  it('cuts the id as the server cuts short_hash: its last seven characters', () => {
    // A commit on dev-null.sh with this id is served with short_hash "888e0cd".
    expect(shortHash('01a26528-235c-7e9b-8a87-f2fab888e0cd')).toBe('888e0cd');
  });

  it('copes with something shorter than a hash', () => {
    expect(shortHash('abc')).toBe('abc');
    expect(shortHash('')).toBe('');
  });
});
