import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, Flame } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { Feed, type FeedItem, feedItems } from '@/components/feed';
import { Header } from '@/components/header';
import { SkeletonRow } from '@/components/skeleton-row';
import { Text } from '@/components/text';
import { Space, useTheme } from '@/constants/theme';
import { useAccount } from '@/lib/account';
import { api } from '@/lib/client';
import { useNow } from '@/lib/now';
import { retryUnlessMissing } from '@/lib/query-client';
import { feedRows } from '@/lib/timeline';
import { useCommitHandlers } from '@/lib/use-commit-handlers';

/** One hot topic, as its page on the web shows it: the headline, its recap while there is one, and the week's commits about it, newest first. */
export default function HeadlineScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const account = useAccount();
  const handlers = useCommitHandlers();
  const now = useNow();
  const params = useLocalSearchParams<{ id: string; name?: string }>();
  const [refreshing, setRefreshing] = useState(false);

  const headline = useQuery({ queryKey: ['headline', params.id], queryFn: () => api.headline(params.id), staleTime: 60_000, retry: retryUnlessMissing });

  const list = useMemo(() => headline.data?.commits ?? [], [headline.data]);
  const items = useMemo<FeedItem[]>(() => feedItems(feedRows(list, now)), [list, now]);
  // The list that led here already knew the name; it shows while the page loads.
  const name = headline.data?.name || params.name || '';
  const summary = headline.data?.summary ?? null;

  const refresh = async () => {
    setRefreshing(true);

    try {
      await headline.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.surface }]}>
      <Header
        title={
          <View style={styles.titleRow}>
            <Pressable onPress={() => router.back()} hitSlop={8} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
              <ChevronLeft size={24} color={theme.ink} strokeWidth={2} />
            </Pressable>
            <Flame size={16} color={theme.warning} strokeWidth={2} />
            <Text variant="name" style={styles.title}>Hot topic</Text>
          </View>
        }
      />
      <Feed
        items={items}
        viewerId={account.user?.id}
        handlers={handlers}
        contentContainerStyle={{ paddingBottom: insets.bottom }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={theme.inkMuted} />}
        ListHeaderComponent={
          name !== '' ? (
            <View style={[styles.header, { borderBottomColor: theme.hairline, backgroundColor: theme.surface }]}>
              <Text variant="title">{name}</Text>
              {summary ? <Text>{summary}</Text> : null}
            </View>
          ) : null
        }
        ListEmptyComponent={
          headline.isPending ? (
            <View>
              {Array.from({ length: 3 }, (_, i) => (
                <SkeletonRow key={i} />
              ))}
            </View>
          ) : headline.isError ? (
            <EmptyState fatal={headline.error.message} action="Try again" onAction={() => headline.refetch()} />
          ) : (
            <EmptyState fatal="fatal: nothing to show">The commits about this have aged out, or you can no longer see them.</EmptyState>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: -8 },
  back: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16 },
  header: { paddingHorizontal: Space.gutter, paddingTop: 20, paddingBottom: 16, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth },
});
