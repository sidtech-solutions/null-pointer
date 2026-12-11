import { environmentLine, issueEnvironment } from '../issues';

describe('issueEnvironment', () => {
  it('describes the phone in the web\'s fields', () => {
    expect(issueEnvironment({ app: 'Null Pointer', version: '1.1.2', os: 'iOS 18.2', width: 393.4, height: 852, pixelRatio: 3, language: 'en-IN', dark: true })).toEqual({
      browser: 'Null Pointer 1.1.2',
      os: 'iOS 18.2',
      viewport: '393x852',
      pixel_ratio: '3',
      language: 'en-IN',
      color_scheme: 'dark',
    });
  });

  it('leaves out what it does not know', () => {
    expect(issueEnvironment({ app: 'Null Pointer' })).toEqual({ browser: 'Null Pointer' });
    expect(issueEnvironment({ app: 'Null Pointer', os: '  ', language: null, dark: false })).toEqual({ browser: 'Null Pointer', color_scheme: 'light' });
  });

  it('keeps every field within what the server takes', () => {
    expect(issueEnvironment({ app: 'x'.repeat(300) }).browser).toHaveLength(100);
  });
});

describe('environmentLine', () => {
  it('reads as one line', () => {
    expect(environmentLine({ browser: 'Null Pointer 1.1.2', os: 'Android 16' })).toBe('Null Pointer 1.1.2 · Android 16');
    expect(environmentLine({})).toBe('');
  });
});
