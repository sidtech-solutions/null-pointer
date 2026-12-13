// The @handles a GitHub bio or company tags, in step with the web's bio-text.tsx.

const Mention = /(?<![\w.\/-])@([A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)/g;

export type BioPart = { kind: 'text'; text: string } | { kind: 'tag'; handle: string; profile: string | null };

/** A bio cut into prose and tags; `profiles` maps a lowercase handle to its page on dev/null. */
export function bioParts(bio: string, profiles?: Record<string, unknown> | null): BioPart[] {
  const parts: BioPart[] = [];
  let last = 0;

  for (const match of bio.matchAll(Mention)) {
    const index = match.index ?? 0;
    const profile = profiles && !Array.isArray(profiles) ? profiles[match[1].toLowerCase()] : null;

    if (index > last) {
      parts.push({ kind: 'text', text: bio.slice(last, index) });
    }

    parts.push({ kind: 'tag', handle: match[1], profile: typeof profile === 'string' ? profile : null });
    last = index + match[0].length;
  }

  if (last < bio.length) {
    parts.push({ kind: 'text', text: bio.slice(last) });
  }

  return parts;
}
