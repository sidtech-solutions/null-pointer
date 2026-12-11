import { type InfiniteData, useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert } from 'react-native';

import { api, ApiError } from './client';
import { notify } from './haptics';
import type { Guild, GuildBoard } from './types';

type Directory = InfiniteData<{ data: Guild[]; next: number | null }>;

/** What a join or a leave changes on a guild, kept from before the change so a refusal can put it back exactly. */
type Flags = Pick<Guild, 'is_joined' | 'is_muted' | 'member_count'>;

/**
 * Joining or leaving a guild, optimistic as a follow is: the directory and the board both move at once and move back
 * if the server refuses. Joining clears a mute, as on the web.
 */
export function useGuildMembership() {
  const queryClient = useQueryClient();

  const patch = (handle: string, change: (guild: Guild) => Guild) => {
    queryClient.setQueriesData<Directory>({ queryKey: ['guilds'] }, (data) =>
      data && Array.isArray(data.pages) ? { ...data, pages: data.pages.map((page) => ({ ...page, data: page.data.map((guild) => (guild.handle === handle ? change(guild) : guild)) })) } : data,
    );
    queryClient.setQueriesData<InfiniteData<GuildBoard>>({ queryKey: ['guild', handle] }, (data) =>
      data && Array.isArray(data.pages) ? { ...data, pages: data.pages.map((page) => (page.guild ? { ...page, guild: change(page.guild) } : page)) } : data,
    );
  };

  const find = (handle: string): Flags | null => {
    for (const [, data] of queryClient.getQueriesData<InfiniteData<GuildBoard>>({ queryKey: ['guild', handle] })) {
      const guild = data?.pages?.[0]?.guild;

      if (guild) {
        return { is_joined: guild.is_joined, is_muted: guild.is_muted, member_count: guild.member_count };
      }
    }

    for (const [, data] of queryClient.getQueriesData<Directory>({ queryKey: ['guilds'] })) {
      for (const page of data?.pages ?? []) {
        const guild = page.data.find((candidate) => candidate.handle === handle);

        if (guild) {
          return { is_joined: guild.is_joined, is_muted: guild.is_muted, member_count: guild.member_count };
        }
      }
    }

    return null;
  };

  return useMutation({
    mutationFn: ({ handle, join }: { handle: string; join: boolean }) => (join ? api.joinGuild(handle) : api.leaveGuild(handle)),
    onMutate: ({ handle, join }) => {
      const before = find(handle);

      patch(handle, (guild) => ({ ...guild, is_joined: join, is_muted: join ? false : guild.is_muted, member_count: Math.max(0, (guild.member_count ?? 0) + (join ? 1 : -1)) }));

      return { before };
    },
    onError: (error, { handle, join }, context) => {
      const before = context?.before;

      if (before) {
        patch(handle, (guild) => ({ ...guild, ...before }));
      } else {
        queryClient.invalidateQueries({ queryKey: ['guild', handle] });
        queryClient.invalidateQueries({ queryKey: ['guilds'] });
      }

      notify('error');
      Alert.alert(error instanceof ApiError ? error.firstError() : join ? 'fatal: could not join the guild.' : 'fatal: could not leave the guild.');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['joined-guilds'] });
      queryClient.invalidateQueries({ queryKey: ['log', 'following'] });
    },
  });
}
