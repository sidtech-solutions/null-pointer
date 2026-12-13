import { guildForHashtag, guildFormError, guildLabels, hashtagOf, missedLabel, uniqueBy } from '../guilds';

const laravel = { handle: 'laravel', name: 'Laravel', emoji: '🔥', icon_url: null };
const php = { handle: 'php', name: 'PHP', emoji: '🐘', icon_url: null };

describe('guildLabels', () => {
  it('shows nothing for a commit that names no guild', () => {
    expect(guildLabels({ guild: null, guild_mentions: [] })).toEqual({ guilds: [], note: null });
    expect(guildLabels({})).toEqual({ guilds: [], note: null });
    expect(guildLabels({ guild_mentions: null })).toEqual({ guilds: [], note: null });
  });

  it('names the board a commit was posted to', () => {
    expect(guildLabels({ guild: laravel, guild_mentions: { php } })).toEqual({ guilds: [laravel], note: 'board post' });
  });

  it('names the guilds the hashtags match, whether the server keyed them or listed them', () => {
    expect(guildLabels({ guild: null, guild_mentions: { laravel, php } })).toEqual({ guilds: [laravel, php], note: null });
    expect(guildLabels({ guild_mentions: [laravel, laravel] })).toEqual({ guilds: [laravel], note: null });
  });

  it('says a commit is on Following because of a joined guild, and leads with that guild', () => {
    expect(guildLabels({ guild_mentions: { laravel, php }, joined_guild: 'PHP' })).toEqual({ guilds: [php, laravel], note: 'because you joined' });
    expect(guildLabels({ guild: laravel, joined_guild: 'laravel' })).toEqual({ guilds: [laravel], note: 'because you joined' });
  });

  it('still labels the joined guild when its badge is missing', () => {
    expect(guildLabels({ guild_mentions: [], joined_guild: 'rust' })).toEqual({ guilds: [{ handle: 'rust', name: 'rust', emoji: null }], note: 'because you joined' });
  });

  it('ignores badges without a handle', () => {
    expect(guildLabels({ guild_mentions: { broken: { name: 'x' } as never, php } })).toEqual({ guilds: [php], note: null });
  });
});

describe('guildForHashtag', () => {
  it('names the guild a hashtag matches, whatever its case', () => {
    expect(guildForHashtag({ guild_mentions: { php } }, 'PHP')).toBe('php');
    expect(guildForHashtag({ guild: laravel, guild_mentions: [] }, 'laravel')).toBe('laravel');
  });

  it('is null for any other hashtag', () => {
    expect(guildForHashtag({ guild_mentions: { php } }, 'rust')).toBeNull();
    expect(guildForHashtag({ guild_mentions: [] }, 'php')).toBeNull();
  });
});

describe('missedLabel', () => {
  it('is nothing for none, the count, or 99+', () => {
    expect(missedLabel(0)).toBeNull();
    expect(missedLabel(undefined)).toBeNull();
    expect(missedLabel(3)).toBe('3');
    expect(missedLabel(99)).toBe('99');
    expect(missedLabel(120)).toBe('99+');
  });
});

describe('uniqueBy', () => {
  it('keeps the first of each, in order', () => {
    expect(uniqueBy([{ id: 'a' }, { id: 'b' }, { id: 'a' }, { id: 'c' }], (item) => item.id)).toEqual([{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
    expect(uniqueBy([], (item: { id: string }) => item.id)).toEqual([]);
  });
});

describe('hashtagOf', () => {
  it('keeps letters, numbers and underscores, lowercased', () => {
    expect(hashtagOf('Claude Code!')).toBe('claudecode');
    expect(hashtagOf('  Rust_2024 🦀 ')).toBe('rust_2024');
    expect(hashtagOf('Ünïcode')).toBe('ünïcode');
  });
});

describe('guildFormError', () => {
  it('passes a named, described guild', () => {
    expect(guildFormError('Claude Code', 'For people who use it.')).toBeNull();
  });

  it('wants a name, a letter first, and a description', () => {
    expect(guildFormError(' ', 'x')).toBe('Give the guild a display name.');
    expect(guildFormError('123', 'x')).toBe('Use a name whose hashtag starts with a letter.');
    expect(guildFormError('PHP', ' ')).toBe('Say what the guild is about.');
  });

  it('keeps an edited guild on its hashtag', () => {
    expect(guildFormError('P H P', 'x', 'php')).toBeNull();
    expect(guildFormError('PHP 8', 'x', 'php')).toBe('The name has to keep the hashtag #php.');
  });
});
