import type { Href } from 'expo-router';

import type { Commit } from './types';

type Named = { handle: string; type?: string | null };

/** Whether a commit's author, a notification's actor or a search hit is an organization rather than a person. */
export function isOrganization(profile: { type?: string | null } | null | undefined): boolean {
  return profile?.type === 'organization';
}

/** The screen a profile opens: an organization has its own page, anyone else a user profile. */
export function profileHref(profile: Named): Href {
  return isOrganization(profile) ? { pathname: '/orgs/[handle]', params: { handle: profile.handle } } : { pathname: '/users/[username]', params: { username: profile.handle } };
}

/**
 * Whether a commit is the reader's own, as the server sees it: theirs, or from an organization they are a member of.
 * Either may delete it; neither may star, report or vote on it.
 */
export function isOwnCommit(commit: Pick<Commit, 'author'>, viewerId: string | number | null | undefined, organizationIds: readonly string[] = []): boolean {
  const authorId = commit.author?.id;

  if (viewerId === undefined || viewerId === null || authorId === undefined || authorId === null) {
    return false;
  }

  return String(authorId) === String(viewerId) || organizationIds.includes(String(authorId));
}
