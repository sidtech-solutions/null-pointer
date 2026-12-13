// Hashtags in prose, in step with the web's lib/hashtags.ts.

export const HashtagPattern = /(?<![\p{L}\p{M}\p{N}_&/#>-])#\p{L}[\p{L}\p{M}\p{N}_]*/gu;

export type ProseMark = { kind: 'hashtag'; index: number; length: number; text: string; value: string };

/** Hashtags in a run of prose, in order. */
export function proseMarks(text: string): ProseMark[] {
  return Array.from(text.matchAll(HashtagPattern), (match) => ({ kind: 'hashtag' as const, index: match.index ?? 0, length: match[0].length, text: match[0], value: match[0].slice(1) }));
}
