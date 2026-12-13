import { FlashList } from '@shopify/flash-list';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ChevronLeft, Plus, X } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { GuildIcon } from '@/components/guild-icon';
import { Header } from '@/components/header';
import { PersonSkeleton } from '@/components/person-skeleton';
import { Text } from '@/components/text';
import { Radius, Space, useTheme } from '@/constants/theme';
import { api, ApiError } from '@/lib/client';
import { compact } from '@/lib/display';
import { uniqueBy } from '@/lib/guilds';
import { retryUnlessMissing } from '@/lib/query-client';
import type { Guild } from '@/lib/types';
import { useGuildMembership } from '@/lib/use-guild-membership';

/** The guild directory, as the web's Guilds page lists it: by member count, searched by name, hashtag or description. */
export default function GuildsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const membership = useGuildMembership();
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setTerm(text.trim().replace(/^#/, '')), 400);

    return () => clearTimeout(timer);
  }, [text]);

  const query = useInfiniteQuery({
    queryKey: ['guilds', term],
    queryFn: ({ pageParam }) => api.guilds(term, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => last.next,
    retry: retryUnlessMissing,
  });

  const guilds = useMemo(() => uniqueBy(query.data?.pages.flatMap((page) => page.data) ?? [], (guild) => guild.handle), [query.data]);
  // Guilds are a preview: an account they are not open to is told so, not shown a server error.
  const unavailable = query.error instanceof ApiError && query.error.status === 404;

  return (
    <View style={[styles.screen, { backgroundColor: theme.surface }]}>
      <Header
        title={
          <View style={styles.titleRow}>
            <Pressable onPress={() => router.back()} hitSlop={8} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
              <ChevronLeft size={24} color={theme.ink} strokeWidth={2} />
            </Pressable>
            <Text variant="name" style={styles.title}>Guilds</Text>
          </View>
        }
        right={
          unavailable ? null : (
            <Pressable onPress={() => router.push('/guild-form')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Create a guild">
              <Plus size={22} color={theme.ink} strokeWidth={2} />
            </Pressable>
          )
        }
      />

      <View style={[styles.searchRow, { borderBottomColor: theme.hairline }]}>
        <View style={[styles.search, { backgroundColor: theme.wash }]}>
          <Text variant="mono" muted>#</Text>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="a guild's name, hashtag or topic"
            placeholderTextColor={theme.inkMuted}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            maxLength={100}
            style={[styles.input, { color: theme.ink }]}
            accessibilityLabel="Search guilds"
          />
          {text !== '' && (
            <Pressable onPress={() => setText('')} hitSlop={14} accessibilityRole="button" accessibilityLabel="Clear search">
              <X size={16} color={theme.inkMuted} strokeWidth={2} />
            </Pressable>
          )}
        </View>
      </View>

      <FlashList
        data={guilds}
        keyExtractor={(guild: Guild) => guild.handle}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);

              try {
                await query.refetch();
              } finally {
                setRefreshing(false);
              }
            }}
            tintColor={theme.inkMuted}
          />
        }
        renderItem={({ item }) => {
          const busy = membership.isPending && membership.variables?.handle === item.handle;

          return (
            <Pressable onPress={() => router.push({ pathname: '/guilds/[handle]', params: { handle: item.handle } })} style={({ pressed }) => [styles.row, { borderBottomColor: theme.hairline }, pressed && { backgroundColor: theme.wash }]} accessibilityRole="button" accessibilityLabel={`${item.name || item.handle}, ${item.member_count ?? 0} members`}>
              <GuildIcon guild={item} size={40} />
              <View style={styles.column}>
                <View style={styles.names}>
                  <Text variant="name" numberOfLines={1} style={styles.shrink}>{item.name || item.handle}</Text>
                  {item.is_paused && <Chip label="Paused" />}
                  {item.is_muted && <Chip label="Muted" />}
                </View>
                <Text variant="mono" muted numberOfLines={1}>#{item.handle} · {compact(item.member_count ?? 0)} {item.member_count === 1 ? 'member' : 'members'}</Text>
                {item.description ? <Text variant="small" numberOfLines={2}>{item.description}</Text> : null}
              </View>
              <Button title={item.is_joined ? 'Leave' : 'Join'} variant={item.is_joined ? 'outline' : 'primary'} size="sm" busy={busy} disabled={membership.isPending} onPress={() => membership.mutate({ handle: item.handle, join: !item.is_joined })} />
            </Pressable>
          );
        }}
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) {
            query.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.6}
        ListEmptyComponent={
          query.isPending ? (
            <PersonSkeleton />
          ) : unavailable ? (
            <EmptyState fatal="fatal: guilds are not open yet">Guilds are a preview on dev-null.sh and are not available to your account yet.</EmptyState>
          ) : query.isError ? (
            <EmptyState fatal={query.error.message} action="Try again" onAction={() => query.refetch()} />
          ) : term !== '' ? (
            <EmptyState fatal={`fatal: no guild matches '${term}'`} />
          ) : (
            <EmptyState fatal="fatal: no guilds yet">Guilds are public groups around a hashtag. None exist yet.</EmptyState>
          )
        }
        ListFooterComponent={query.isFetchingNextPage ? <PersonSkeleton count={1} /> : null}
      />
    </View>
  );
}

function Chip({ label }: { label: string }) {
  const theme = useTheme();

  return (
    <View style={[styles.chip, { backgroundColor: theme.wash }]}>
      <Text variant="small" muted style={styles.chipText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: -8 },
  back: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16 },
  searchRow: { paddingHorizontal: Space.gutter, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 12, borderRadius: Radius.lg },
  input: { flex: 1, fontSize: 15, paddingVertical: 0 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: Space.gutter, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  column: { flex: 1, gap: 2 },
  names: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  shrink: { flexShrink: 1 },
  chip: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: Radius.sm },
  chipText: { fontSize: 12, lineHeight: 16 },
});
