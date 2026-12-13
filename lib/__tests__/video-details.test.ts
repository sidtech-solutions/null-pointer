import type { LinkPreview } from '../types';
import { needsVideoDetails, readVideoDetails, scrapedTitle } from '../video-details';

const youtube = (embed: Partial<NonNullable<LinkPreview['embed']>> = {}): LinkPreview => ({ url: 'https://youtu.be/abc', embed: { provider: 'YouTube', kind: 'video', src: 'https://www.youtube.com/embed/abc', ...embed } });

describe('needsVideoDetails', () => {
  it('asks only for YouTube cards without a title', () => {
    expect(needsVideoDetails(youtube())).toBe(true);
    expect(needsVideoDetails(youtube({ title: 'Named' }))).toBe(false);
    expect(needsVideoDetails(youtube({ provider: 'Vimeo' }))).toBe(false);
    expect(needsVideoDetails({ url: 'https://example.com' })).toBe(false);
    expect(needsVideoDetails({ ...youtube(), url: 'http://youtu.be/abc' })).toBe(false);
    expect(needsVideoDetails(null)).toBe(false);
  });
});

describe('scrapedTitle', () => {
  it('drops the bare site name', () => {
    expect(scrapedTitle('Talk - YouTube')).toBe('Talk');
    expect(scrapedTitle(' - YouTube')).toBeNull();
    expect(scrapedTitle(null)).toBeNull();
  });
});

describe('readVideoDetails', () => {
  it('reads the title, channel and an https thumbnail', () => {
    expect(readVideoDetails({ title: 'Talk', author_name: 'Laracon', thumbnail_url: 'https://i.ytimg.com/vi/abc/hqdefault.jpg' })).toEqual({ title: 'Talk', author: 'Laracon', thumbnail: 'https://i.ytimg.com/vi/abc/hqdefault.jpg' });
    expect(readVideoDetails({ title: 'Talk', thumbnail_url: 'http://x/y.jpg' })).toEqual({ title: 'Talk', author: null, thumbnail: null });
  });

  it('is null without a title', () => {
    expect(readVideoDetails({ author_name: 'x' })).toBeNull();
    expect(readVideoDetails('nope')).toBeNull();
    expect(readVideoDetails(null)).toBeNull();
  });
});
