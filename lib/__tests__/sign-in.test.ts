import { appId, AppName, SignInAttempt } from '../sign-in';

describe('appId', () => {
  const config = { ios: { bundleIdentifier: 'com.example.app' }, android: { package: 'com.example.droid' } };

  it('is the platform and the bundle id or package', () => {
    expect(appId('ios', config)).toBe('ios:com.example.app');
    expect(appId('android', config)).toBe('android:com.example.droid');
  });

  it('is null when the build does not know its id, or it would not pass the server', () => {
    expect(appId('ios', null)).toBeNull();
    expect(appId('ios', {})).toBeNull();
    expect(appId('web', config)).toBeNull();
    expect(appId('ios', { ios: { bundleIdentifier: 'not a bundle id' } })).toBeNull();
  });
});

describe('SignInAttempt.authorizeUrl', () => {
  const fingerprint = `SHA256:${'A'.repeat(43)}`;

  it('names the app when it is known', () => {
    const url = new URL(SignInAttempt.start().authorizeUrl('https://dev-null.sh/', fingerprint, 'devnull on a phone', { id: 'ios:com.example.app', name: AppName }));

    expect(url.origin + url.pathname).toBe('https://dev-null.sh/mobile/authorize');
    expect(url.searchParams.get('app_id')).toBe('ios:com.example.app');
    expect(url.searchParams.get('app_name')).toBe('Null Pointer');
    expect(url.searchParams.get('device_name')).toBe('devnull on a phone');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
  });

  it('leaves the app out rather than sending an empty one', () => {
    const url = new URL(SignInAttempt.start().authorizeUrl('https://dev-null.sh', fingerprint, 'devnull on a phone', { id: null, name: AppName }));

    expect(url.searchParams.has('app_id')).toBe(false);
    expect(url.searchParams.get('app_name')).toBe('Null Pointer');
  });
});
