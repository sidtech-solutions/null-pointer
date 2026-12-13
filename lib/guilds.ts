import type { Commit, GuildBadge } from './types';

function isBadge(value: unknown): value is GuildBadge {
  return value !== null && typeof value === 'object' && typeof (value as GuildBadge).handle === 'string' && (value as GuildBadge).handle !== '';
}

/**
 * The guilds a commit shows a label for, and the note beside them. A board post names the guild it was posted to; an
 * ordinary commit names the guilds its hashtags match. On Following, a commit that is only there because of a joined
 * guild says so, as the web's "because you joined" does.
 */
export function guildLabels(commit: Pick<Commit, 'guild' | 'guild_mentions' | 'joined_guild'>): { guilds: GuildBadge[]; note: string | null } {
  const joined = typeof commit.joined_guild === 'string' && commit.joined_guild !== '' ? commit.joined_guild.toLowerCase() : null;

  if (isBadge(commit.guild)) {
    return { guilds: [commit.guild], note: joined === commit.guild.handle.toLowerCase() ? 'because you joined' : 'board post' };
  }

  // The server sends an object keyed by handle, or an empty list when the body names no guild.
  const mentions = commit.guild_mentions && typeof commit.guild_mentions === 'object' ? Object.values(commit.guild_mentions).filter(isBadge) : [];
  const seen = new Set<string>();
  const guilds = mentions.filter((guild) => {
    const key = guild.handle.toLowerCase();

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);

    return true;
  });

  if (joined === null) {
    return { guilds, note: null };
  }

  // The guild that brought the commit to Following leads, even if the server left its badge out.
  const lead = guilds.find((guild) => guild.handle.toLowerCase() === joined) ?? { handle: commit.joined_guild as string, name: commit.joined_guild as string, emoji: null };

  return { guilds: [lead, ...guilds.filter((guild) => guild !== lead)], note: 'because you joined' };
}

/** How a count of missed commits shows on a badge: nothing for none, capped as the web caps it. */
export function missedLabel(count: number | null | undefined): string | null {
  if (typeof count !== 'number' || !Number.isFinite(count) || count < 1) {
    return null;
  }

  return count > 99 ? '99+' : String(Math.floor(count));
}

/**
 * The items without repeats, first one kept. A list paged by number repeats its boundary row when something is
 * added on top between two pages, and a list must not be handed the same key twice.
 */
export function uniqueBy<T>(items: T[], key: (item: T) => string): T[] {
  const seen = new Set<string>();

  return items.filter((item) => {
    const id = key(item);

    if (seen.has(id)) {
      return false;
    }

    seen.add(id);

    return true;
  });
}

/** The guild a hashtag in this commit names, by handle, or null when it names none. */
export function guildForHashtag(commit: Pick<Commit, 'guild' | 'guild_mentions'>, tag: string): string | null {
  const handle = tag.toLowerCase();
  const mentions = commit.guild_mentions && typeof commit.guild_mentions === 'object' ? Object.values(commit.guild_mentions).filter(isBadge) : [];
  const guilds = isBadge(commit.guild) ? [commit.guild, ...mentions] : mentions;

  return guilds.find((guild) => guild.handle.toLowerCase() === handle)?.handle ?? null;
}

export const GuildNameMax = 60;
export const GuildDescriptionMax = 500;
export const GuildIconMaxBytes = 2 * 1024 * 1024;

/** The hashtag a display name stands for: its letters, numbers and underscores, lowercased, as the server makes it. */
export function hashtagOf(name: string): string {
  return name.replace(/[^\p{L}\p{M}\p{N}_]+/gu, '').toLowerCase();
}

/** Why a guild form cannot be sent yet, or null. `fixed` is the hashtag an edit has to keep. */
export function guildFormError(name: string, description: string, fixed?: string | null): string | null {
  const hashtag = hashtagOf(name);

  if (name.trim() === '') {
    return 'Give the guild a display name.';
  }

  if (!/^\p{L}/u.test(hashtag) || Array.from(hashtag).length > GuildNameMax) {
    return 'Use a name whose hashtag starts with a letter.';
  }

  if (fixed && hashtag !== fixed.toLowerCase()) {
    return `The name has to keep the hashtag #${fixed}.`;
  }

  return description.trim() === '' ? 'Say what the guild is about.' : null;
}
