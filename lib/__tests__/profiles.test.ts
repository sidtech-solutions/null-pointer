import { isOrganization, isOwnCommit, profileHref } from '../profiles';
import type { Commit } from '../types';

describe('isOrganization', () => {
  it('is true only for a profile the server typed as an organization', () => {
    expect(isOrganization({ type: 'organization' })).toBe(true);
    expect(isOrganization({ type: 'user' })).toBe(false);
    expect(isOrganization({})).toBe(false);
    expect(isOrganization(null)).toBe(false);
    expect(isOrganization(undefined)).toBe(false);
  });
});

describe('profileHref', () => {
  it('opens an organization on its own page', () => {
    expect(profileHref({ handle: 'laravel', type: 'organization' })).toEqual({ pathname: '/orgs/[handle]', params: { handle: 'laravel' } });
  });

  it('opens a user, or a profile from before the server typed them, on a user profile', () => {
    expect(profileHref({ handle: 'nunomaduro', type: 'user' })).toEqual({ pathname: '/users/[username]', params: { username: 'nunomaduro' } });
    expect(profileHref({ handle: 'nunomaduro' })).toEqual({ pathname: '/users/[username]', params: { username: 'nunomaduro' } });
  });
});

describe('isOwnCommit', () => {
  const by = (id: string, type: 'user' | 'organization' = 'user') => ({ author: { id, type, handle: 'x', name: null, avatar_url: null, lane: null } }) as Pick<Commit, 'author'>;

  it('is the reader\'s own when they wrote it', () => {
    expect(isOwnCommit(by('u1'), 'u1')).toBe(true);
    expect(isOwnCommit(by('u2'), 'u1')).toBe(false);
  });

  it('is the reader\'s own when it is from an organization they belong to', () => {
    expect(isOwnCommit(by('o1', 'organization'), 'u1', ['o1'])).toBe(true);
    expect(isOwnCommit(by('o2', 'organization'), 'u1', ['o1'])).toBe(false);
  });

  it('is nobody\'s while signed out, or for a tombstone without an author', () => {
    expect(isOwnCommit(by('u1'), undefined)).toBe(false);
    expect(isOwnCommit({ author: undefined } as unknown as Pick<Commit, 'author'>, 'u1')).toBe(false);
  });
});
