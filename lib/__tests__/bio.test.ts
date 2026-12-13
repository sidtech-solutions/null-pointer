import { bioParts } from '../bio';

describe('bioParts', () => {
  it('tags handles, linking the ones with a page', () => {
    expect(bioParts('Building @laravel with @nobody.', { laravel: 'Laravel' })).toEqual([
      { kind: 'text', text: 'Building ' },
      { kind: 'tag', handle: 'laravel', profile: 'Laravel' },
      { kind: 'text', text: ' with ' },
      { kind: 'tag', handle: 'nobody', profile: null },
      { kind: 'text', text: '.' },
    ]);
  });

  it('leaves emails and plain text alone', () => {
    expect(bioParts('mail me@example.com')).toEqual([{ kind: 'text', text: 'mail me@example.com' }]);
  });

  it('ignores the empty list PHP sends for no profiles', () => {
    expect(bioParts('@length', [] as never)).toEqual([{ kind: 'tag', handle: 'length', profile: null }]);
  });
});
