/** What a /feature or /bug issue opens as on GitHub. */
export type IssueCommand = '/feature' | '/bug';

/** The fields dev-null.sh folds under an issue so maintainers can reproduce it; each up to 100 characters. */
export type IssueEnvironment = Partial<Record<'browser' | 'os' | 'viewport' | 'pixel_ratio' | 'language' | 'color_scheme' | 'page', string>>;

export const IssueMinLength = 3;

const FieldMaxLength = 100;

/**
 * The phone as an issue describes it, in the web's fields: the app and its version stand in for the browser. Empty
 * values are left out, and none is longer than the server takes.
 */
export function issueEnvironment(details: { app: string; version?: string | null; os?: string | null; width?: number; height?: number; pixelRatio?: number; language?: string | null; dark?: boolean }): IssueEnvironment {
  const environment: IssueEnvironment = {
    browser: [details.app, details.version].filter(Boolean).join(' '),
    os: details.os ?? '',
    viewport: details.width && details.height ? `${Math.round(details.width)}x${Math.round(details.height)}` : '',
    pixel_ratio: details.pixelRatio ? String(details.pixelRatio) : '',
    language: details.language ?? '',
    color_scheme: details.dark === undefined ? '' : details.dark ? 'dark' : 'light',
  };

  return Object.fromEntries(
    Object.entries(environment)
      .map(([name, value]) => [name, String(value ?? '').trim().slice(0, FieldMaxLength)] as const)
      .filter(([, value]) => value !== ''),
  );
}

/** The environment as one line, to show the reporter what goes into the public issue. */
export function environmentLine(environment: IssueEnvironment): string {
  return Object.values(environment).join(' · ');
}
