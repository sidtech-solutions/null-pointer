import type { Href } from 'expo-router';

type Named = { handle: string; type?: string | null };

/** Whether a commit's author, a notification's actor or a search hit is an organization rather than a person. */
export function isOrganization(profile: { type?: string | null } | null | undefined): boolean {
  return profile?.type === 'organization';
}

/** The screen a profile opens: an organization has its own page, anyone else a user profile. */
export function profileHref(profile: Named): Href {
  return isOrganization(profile) ? { pathname: '/orgs/[handle]', params: { handle: profile.handle } } : { pathname: '/users/[username]', params: { username: profile.handle } };
}
