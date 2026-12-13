import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, Ellipsis, Pin, SquarePen, Users } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Platform, Pressable, RefreshControl, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import type { CommitHandlers } from '@/components/commit-actions';
import { CommitRow } from '@/components/commit-row';
import { EmptyState } from '@/components/empty-state';
import { Feed, type FeedItem, feedItems } from '@/components/feed';
import { GuildIcon } from '@/components/guild-icon';
import { GuildReportSheet } from '@/components/guild-report-sheet';
import { Header } from '@/components/header';
import { RootRow } from '@/components/root-row';
import { SkeletonRow } from '@/components/skeleton-row';
import { Text } from '@/components/text';
import { Radius, Space, useTheme } from '@/constants/theme';
import { useAccount } from '@/lib/account';
import { api, ApiError, baseUrl } from '@/lib/client';
import { compact, shortHash } from '@/lib/display';
import { uniqueBy } from '@/lib/guilds';
import { notify } from '@/lib/haptics';
import { useNow } from '@/lib/now';
import { showOptions } from '@/lib/options';
import { retryUnlessMissing } from '@/lib/query-client';
import { feedRows } from '@/lib/timeline';
import { toast } from '@/lib/toast';
import type { Commit } from '@/lib/types';
import { useCommitHandlers } from '@/lib/use-commit-handlers';
import { useGuildMembership } from '@/lib/use-guild-membership';

/**
 * A guild's bulletin board, as its page on the web shows it: the commits posted to it and the ones carrying its
 * hashtag, newest first, under the moderator's pin. Joining brings them to Following; opening the board clears what
 * was missed.
 */
export default function GuildScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const account = useAccount();
  const queryClient = useQueryClient();
  const handlers = useCommitHandlers();
  const membership = useGuildMembership();
  const now = useNow();
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const [refreshing, setRefreshing] = useState(false);
  const [reporting, setReporting] = useState(false);

  const board = useInfiniteQuery({
    queryKey: ['guild', handle],
    queryFn: ({ pageParam }) => api.guild(handle, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => last.next,
    retry: retryUnlessMissing,
  });

  const first = board.data?.pages[0];
  const guild = first?.guild;
  const pinned = first?.pinned_commit ?? null;
  const canModerate = first?.can_moderate === true;
  // The pin shows apart, on top, so it is skipped where it also appears in the list.
  const list = useMemo(
    () =>
      uniqueBy(
        (board.data?.pages.flatMap((page) => page.data) ?? []).filter((commit) => commit.id !== pinned?.id),
        (commit) => commit.id,
      ),
    [board.data, pinned?.id],
  );
  const items = useMemo<FeedItem[]>(() => feedItems(feedRows(list, now)), [list, now]);
  const joined = guild?.is_joined === true;

  // Opening the board of a joined guild clears its missed commits, once per visit.
  const marked = useRef(false);

  useEffect(() => {
    if (!joined || marked.current) {
      return;
    }

    marked.current = true;
    api
      .markGuildRead(handle)
      .then(() => queryClient.invalidateQueries({ queryKey: ['joined-guilds'] }))
      .catch(() => undefined);
  }, [joined, handle, queryClient]);

  const mute = useMutation({
    mutationFn: (muted: boolean) => api.muteGuild(handle, muted),
    onSuccess: (_result, muted) => {
      toast(muted ? `Muted #${handle}. Its commits stay out of your logs.` : `Unmuted #${handle}.`);
      queryClient.invalidateQueries({ queryKey: ['guild', handle] });
      queryClient.invalidateQueries({ queryKey: ['guilds'] });
      queryClient.invalidateQueries({ queryKey: ['joined-guilds'] });
      queryClient.invalidateQueries({ queryKey: ['log'] });
    },
    onError: (error) => {
      notify('error');
      Alert.alert(error instanceof ApiError ? error.firstError() : 'fatal: something went wrong.');
    },
  });

  const pin = useMutation({
    mutationFn: ({ commit, pinned: on }: { commit: Commit; pinned: boolean }) => api.pinGuildCommit(handle, commit.id, on),
    onSuccess: (_result, { commit, pinned: on }) => {
      toast(on ? `Pinned ${commit.short_hash || shortHash(commit.id)} to the board.` : `Unpinned ${commit.short_hash || shortHash(commit.id)}.`);
      queryClient.invalidateQueries({ queryKey: ['guild', handle] });
    },
    onError: (error) => {
      notify('error');
      Alert.alert(error instanceof ApiError ? error.firstError() : 'fatal: could not change the pin.');
    },
  });

  // On a board the user moderates, a commit's menu also offers the board's pin.
  const pinnedId = pinned?.id ?? null;
  const pinCommit = pin.mutate;
  const boardHandlers = useMemo<CommitHandlers>(
    () => (canModerate ? { ...handlers, boardGuild: handle, boardPinnedId: pinnedId, onBoardPin: (commit) => pinCommit({ commit, pinned: commit.id !== pinnedId }) } : { ...handlers, boardGuild: handle }),
    [handlers, handle, canModerate, pinnedId, pinCommit],
  );

  const refresh = async () => {
    setRefreshing(true);

    try {
      await board.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const more = () => {
    if (!guild) {
      return;
    }

    const url = guild.html_url ?? `${baseUrl()}/guilds/${guild.handle}`;

    showOptions(`#${guild.handle}`, [
      { label: 'Share link', run: () => Share.share(Platform.OS === 'ios' ? { url } : { message: url }) },
      ...(canModerate ? [{ label: 'Edit guild', run: () => router.push({ pathname: '/guild-form', params: { handle: guild.handle } }) }] : []),
      { label: guild.is_muted ? 'Unmute guild' : 'Mute guild', run: () => mute.mutate(!guild.is_muted) },
      // A moderator has nobody to report their own guild to.
      ...(canModerate ? [] : [{ label: 'Report guild', run: () => setReporting(true), destructive: true }]),
    ]);
  };

  const unavailable = board.error instanceof ApiError && board.error.status === 404;

  const header = (
    <View style={{ backgroundColor: theme.surface }}>
      {guild && (
        <View style={styles.header}>
          <View style={styles.top}>
            <GuildIcon guild={guild} size={72} />
            <View style={styles.actions}>
              <Pressable onPress={more} hitSlop={4} style={({ pressed }) => [styles.iconButton, { backgroundColor: pressed ? theme.wash : theme.shell, borderColor: theme.rail }]} accessibilityRole="button" accessibilityLabel="More">
                <Ellipsis size={16} color={theme.ink} strokeWidth={2} />
              </Pressable>
              <Button
                title={guild.is_joined ? 'Leave' : 'Join'}
                variant={guild.is_joined ? 'outline' : 'primary'}
                size="sm"
                busy={membership.isPending}
                onPress={() => membership.mutate({ handle: guild.handle, join: !guild.is_joined })}
                accessibilityHint={guild.is_joined ? `Leaves #${guild.handle}` : `Joins #${guild.handle}; its commits show on Following`}
              />
            </View>
          </View>

          <View style={styles.names}>
            <Text variant="title">{guild.name || guild.handle}</Text>
            <View style={styles.handle}>
              <Text variant="mono" muted numberOfLines={1} style={styles.shrink}>#{guild.handle}</Text>
              {guild.is_paused && <Chip label="Paused" />}
              {guild.is_muted && <Chip label="Muted" />}
            </View>
          </View>

          {guild.description ? <Text>{guild.description}</Text> : null}
          {guild.is_paused && <Text variant="small" muted>This guild has no moderator, so its board takes no new posts until someone claims it on dev-null.sh.</Text>}

          <View style={styles.meta}>
            <Pressable onPress={() => router.push({ pathname: '/guilds/[handle]/members', params: { handle: guild.handle } })} hitSlop={8} style={styles.members} accessibilityRole="button" accessibilityLabel={`${guild.member_count ?? 0} ${guild.member_count === 1 ? 'member' : 'members'}`} accessibilityHint="Lists them">
              <Users size={14} color={theme.inkMuted} strokeWidth={2} />
              <Text variant="monoMedium">{compact(guild.member_count ?? 0)}</Text>
              <Text variant="small" muted>{guild.member_count === 1 ? 'member' : 'members'}</Text>
            </Pressable>
            <View style={styles.spacer} />
            {!guild.is_paused && (
              <Pressable onPress={() => router.push({ pathname: '/compose', params: { guild: guild.handle } })} hitSlop={8} style={styles.members} accessibilityRole="button" accessibilityLabel={`Post to #${guild.handle}`}>
                <SquarePen size={14} color={theme.primary} strokeWidth={2} />
                <Text variant="small" color={theme.primary}>Post to board</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}

      {!guild && board.isPending && (
        <View style={styles.header}>
          <View style={[styles.emoji, { backgroundColor: theme.wash }]} />
          <View style={[styles.skeletonBar, { backgroundColor: theme.wash, width: 160 }]} />
        </View>
      )}

      {guild && <View style={[styles.rule, { backgroundColor: theme.hairline }]} />}

      {pinned && (
        <>
          <View style={styles.pinned}>
            <Pin size={12} color={theme.inkMuted} strokeWidth={2} />
            <Text variant="mono" muted style={styles.tiny}>Pinned to board</Text>
          </View>
          <CommitRow commit={pinned} continuesNext={false} viewerId={account.user?.id} handlers={boardHandlers} />
        </>
      )}
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: theme.surface }]}>
      <Header
        title={
          <View style={styles.titleRow}>
            <Pressable onPress={() => router.back()} hitSlop={8} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
              <ChevronLeft size={24} color={theme.ink} strokeWidth={2} />
            </Pressable>
            <Text variant="mono" style={styles.title}>#{handle}</Text>
          </View>
        }
      />
      <Feed
        items={items}
        viewerId={account.user?.id}
        handlers={boardHandlers}
        ListHeaderComponent={header}
        contentContainerStyle={{ paddingBottom: insets.bottom }}
        onEndReached={() => {
          if (board.hasNextPage && !board.isFetchingNextPage) {
            board.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.6}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={theme.inkMuted} />}
        ListEmptyComponent={
          board.isPending ? (
            <View>
              {Array.from({ length: 3 }, (_, i) => (
                <SkeletonRow key={i} />
              ))}
            </View>
          ) : unavailable ? (
            <EmptyState fatal={`fatal: no board for #${handle}`}>There is no guild by that hashtag, or guilds are not available to your account yet.</EmptyState>
          ) : board.isError ? (
            <EmptyState fatal={board.error.message} action="Try again" onAction={() => board.refetch()} />
          ) : pinned ? null : (
            <EmptyState fatal="fatal: the board is empty">{`Nothing has been posted to #${handle} yet. Post to its board, or write #${handle} in a commit.`}</EmptyState>
          )
        }
        ListFooterComponent={board.isFetchingNextPage ? <SkeletonRow /> : list.length > 0 && !board.hasNextPage ? <RootRow>{`That's the first commit on #${handle}.`}</RootRow> : null}
      />
      <GuildReportSheet guild={reporting && guild ? guild : null} onClose={() => setReporting(false)} />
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
  title: { fontSize: 15 },
  header: { paddingHorizontal: Space.gutter, paddingTop: 24, paddingBottom: 16, gap: 14 },
  top: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconButton: { width: 36, height: 36, borderRadius: Radius.md, borderCurve: 'continuous', borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  emoji: { width: 72, height: 72, borderRadius: Radius.xl, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
  names: { gap: 4 },
  handle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  shrink: { flexShrink: 1 },
  chip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.sm },
  chipText: { fontSize: 12, lineHeight: 16 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  members: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 28 },
  spacer: { flex: 1 },
  skeletonBar: { height: 14, borderRadius: Radius.sm },
  rule: { height: StyleSheet.hairlineWidth },
  pinned: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: Space.rail, paddingTop: 12 },
  tiny: { fontSize: 12, lineHeight: 16 },
});
