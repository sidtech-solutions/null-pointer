import { asksBeforeSaving } from '../save-image';

jest.mock('expo-file-system', () => ({ Directory: class {}, File: class {}, Paths: { cache: {} } }));
jest.mock('expo-media-library', () => ({ Asset: { create: jest.fn() }, requestPermissionsAsync: jest.fn() }));

describe('asksBeforeSaving', () => {
  it('asks on iOS and on Android before 11', () => {
    expect(asksBeforeSaving('ios', '18.2')).toBe(true);
    expect(asksBeforeSaving('android', 29)).toBe(true);
    expect(asksBeforeSaving('android', 30)).toBe(false);
    expect(asksBeforeSaving('android', 36)).toBe(false);
  });
});
