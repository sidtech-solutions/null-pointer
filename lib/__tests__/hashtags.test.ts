import { proseMarks } from '../hashtags';

const marks = (text: string) => proseMarks(text).map((mark) => `${mark.kind}:${mark.text}`);

describe('proseMarks', () => {
  it('finds hashtags that start with a letter', () => {
    expect(marks('ship #php and #Laravel_12, not #123')).toEqual(['hashtag:#php', 'hashtag:#Laravel_12']);
  });

  it('leaves anchors, entities and paths alone', () => {
    expect(marks('a/#b x&#amp; y#z ##w')).toEqual([]);
  });

  it('finds bare colours that start with a digit', () => {
    expect(marks('use #0af or #1e293b.')).toEqual(['color:#0af', 'color:#1e293b']);
  });

  it('keeps a letter-first hex as a hashtag and a number as an issue', () => {
    expect(marks('#fff #123')).toEqual(['hashtag:#fff']);
  });

  it('reads an explicit colour, and no hashtag inside it', () => {
    expect(proseMarks('try color(#FFF) here')).toEqual([{ kind: 'color', index: 4, length: 11, text: '#FFF', value: '#fff' }]);
  });
});
