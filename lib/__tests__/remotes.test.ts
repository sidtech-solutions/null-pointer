import { pullsOf } from '../remotes';
import type { OrgMember, User } from '../types';

const member = (id: number, readThrough?: number): OrgMember => ({ user: { id, handle: `u${id}`, name: `U${id}` } as User, role: null, read_through_id: readThrough });

describe('pullsOf', () => {
  it('lists who read through a message, leaving out its author and the reader', () => {
    const members = [member(1, 9), member(2, 9), member(3, 5), member(4, 4), member(5)];

    expect(pullsOf(members, { id: 5, user_id: '2' }, { id: 1 })).toEqual({ users: [members[2].user], total: 3 });
  });

  it('counts nobody in an org of one', () => {
    expect(pullsOf([member(1, 3)], { id: 3, user_id: '1' }, { id: 1 })).toEqual({ users: [], total: 0 });
  });
});
