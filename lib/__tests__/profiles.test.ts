import { isOrganization, profileHref } from '../profiles';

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
