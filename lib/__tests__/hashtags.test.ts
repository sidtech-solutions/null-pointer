import { proseMarks } from '../hashtags';

const marks = (text: string) => proseMarks(text).map((mark) => `${mark.kind}:${mark.text}`);

describe('proseMarks', () => {
  it('finds hashtags that start with a letter', () => {
    expect(marks('ship #php and #Laravel_12, not #123')).toEqual(['hashtag:#php', 'hashtag:#Laravel_12']);
  });

  it('leaves anchors, entities and paths alone', () => {
    expect(marks('a/#b x&#amp; y#z ##w')).toEqual([]);
  });
});
