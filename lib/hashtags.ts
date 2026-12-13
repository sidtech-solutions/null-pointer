// Hashtags and hex colours in prose, in step with the web's lib/hashtags.ts and lib/colors.ts.

export const HashtagPattern = /(?<![\p{L}\p{M}\p{N}_&/#>-])#\p{L}[\p{L}\p{M}\p{N}_]*/gu;

const Hex = '[0-9a-f]';
const LongHex = `${Hex}{8}|${Hex}{6}`;
const ShortHex = `${Hex}{3,4}`;

// Either "color(#fff)", or a bare "#0af" that starts with a digit, so "#fff" stays a hashtag and "#123" an issue.
const ColorPattern = new RegExp(
  String.raw`(?<![\p{L}\p{M}\p{N}_#])color\(#(${LongHex}|${ShortHex})\)` +
    String.raw`|(?<!\S)(?:#(?=[0-9])|＃)(${LongHex}|(?=[0-9]*[a-f]|0)${ShortHex})(?=\p{P}*(?:\s|$))`,
  'giu',
);

export type ProseMark = { kind: 'hashtag' | 'color'; index: number; length: number; text: string; value: string };

/** Colours and hashtags in a run of prose, in order; a hashtag inside a colour is left out. */
export function proseMarks(text: string): ProseMark[] {
  const colors: ProseMark[] = Array.from(text.matchAll(ColorPattern), (match) => {
    const value = (match[1] ?? match[2]).toLowerCase();

    return { kind: 'color', index: match.index ?? 0, length: match[0].length, text: `#${match[1] ?? match[2]}`, value: `#${value}` };
  });
  const hashtags: ProseMark[] = Array.from(text.matchAll(HashtagPattern), (match) => ({ kind: 'hashtag' as const, index: match.index ?? 0, length: match[0].length, text: match[0], value: match[0].slice(1) })).filter(
    (hashtag) => !colors.some((color) => hashtag.index >= color.index && hashtag.index < color.index + color.length),
  );

  return [...colors, ...hashtags].sort((a, b) => a.index - b.index);
}
