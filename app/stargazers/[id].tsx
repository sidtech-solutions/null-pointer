import { FlashList } from '@shopify/flash-list';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { Header } from '@/components/header';
import { PersonRow } from '@/components/person-row';
import { PersonSkeleton } from '@/components/person-skeleton';
import { Text } from '@/components/text';
import { useTheme } from '@/constants/theme';
import { api, nextCursor } from '@/lib/client';
import { shortHash } from '@/lib/display';
import type { User } from '@/lib/types';

/** Who starred one of the user's own commits, newest star first. Only its author is told; everyone else sees the count. */
export default function StargazersScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  const query = useInfiniteQuery({
    queryKey: ['stargazers', id],
    queryFn: ({ pageParam }) => api.stargazers(id, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => nextCursor(last),
  });

  const people = useMemo(() => query.data?.pages.flatMap((page) => page.data) ?? [], [query.data]);

  return (
    <View style={[styles.screen, { backgroundColor: theme.surface }]}>
      <Header
        title={
          <View style={styles.titleRow}>
            <Pressable onPress={() => router.back()} hitSlop={8} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
              <ChevronLeft size={24} color={theme.ink} strokeWidth={2} />
            </Pressable>
            <Text variant="name" style={styles.title}>Starred by</Text>
            <Text variant="mono" muted>{shortHash(id)}</Text>
          </View>
        }
      />
      <FlashList
        data={people}
        keyExtractor={(item: User) => String(item.id ?? item.handle)}
        contentContainerStyle={{ paddingBottom: insets.bottom }}
        renderItem={({ item }) => <PersonRow user={item} onPress={() => router.push({ pathname: '/users/[username]', params: { username: item.handle } })} />}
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
            <EmptyState fatal="fatal: no stars yet">When someone stars this commit, they show up here.</EmptyState>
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
});
