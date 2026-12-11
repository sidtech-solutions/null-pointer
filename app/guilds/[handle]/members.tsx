import { FlashList } from '@shopify/flash-list';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { FollowButton } from '@/components/follow-button';
import { Header } from '@/components/header';
import { PersonRow } from '@/components/person-row';
import { PersonSkeleton } from '@/components/person-skeleton';
import { Text } from '@/components/text';
import { useTheme } from '@/constants/theme';
import { useAccount } from '@/lib/account';
import { api } from '@/lib/client';
import { uniqueBy } from '@/lib/guilds';
import { retryUnlessMissing } from '@/lib/query-client';
import type { SuggestedUser } from '@/lib/types';

/** A guild's members, as its members page lists them: the moderator first, then the newest joins. */
export default function GuildMembersScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const account = useAccount();
  const { handle } = useLocalSearchParams<{ handle: string }>();

  const query = useInfiniteQuery({
    queryKey: ['guild-members', handle],
    queryFn: ({ pageParam }) => api.guildMembers(handle, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => last.next,
    retry: retryUnlessMissing,
  });

  const people = useMemo(() => uniqueBy(query.data?.pages.flatMap((page) => page.data) ?? [], (member) => String(member.id ?? member.handle)), [query.data]);
  const moderatorId = query.data?.pages[0]?.moderator_id ?? null;

  return (
    <View style={[styles.screen, { backgroundColor: theme.surface }]}>
      <Header
        title={
          <View style={styles.titleRow}>
            <Pressable onPress={() => router.back()} hitSlop={8} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
              <ChevronLeft size={24} color={theme.ink} strokeWidth={2} />
            </Pressable>
            <Text variant="name" style={styles.title}>Members</Text>
            <Text variant="mono" muted numberOfLines={1} style={styles.shrink}>#{handle}</Text>
          </View>
        }
      />
      <FlashList
        data={people}
        keyExtractor={(item: SuggestedUser) => String(item.id ?? item.handle)}
        contentContainerStyle={{ paddingBottom: insets.bottom }}
        renderItem={({ item }) => (
          <PersonRow
            user={item}
            tag={moderatorId !== null && String(item.id) === moderatorId ? 'Moderator' : item.follows_you ? 'Follows you' : null}
            onPress={() => router.push({ pathname: '/users/[username]', params: { username: item.handle } })}
            right={String(item.id) !== String(account.user?.id) && typeof item.is_followed === 'boolean' ? <FollowButton username={item.handle} isFollowing={item.is_followed} /> : null}
          />
        )}
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) {
            query.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.6}
        ListEmptyComponent={
          query.isPending ? (
            <PersonSkeleton />
          ) : query.isError ? (
            <EmptyState fatal={query.error.message} action="Try again" onAction={() => query.refetch()} />
          ) : (
            <EmptyState fatal="fatal: no members yet">Nobody has joined this guild yet.</EmptyState>
          )
        }
        ListFooterComponent={query.isFetchingNextPage ? <PersonSkeleton count={1} /> : null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: -8 },
  back: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16 },
  shrink: { flexShrink: 1 },
});
