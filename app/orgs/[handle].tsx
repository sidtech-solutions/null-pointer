import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, Flag, Link as LinkIcon, MapPin, Settings, Terminal } from 'lucide-react-native';
import { type ReactNode, useMemo, useState } from 'react';
import { Alert, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { BioText } from '@/components/bio-text';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { Feed, type FeedItem, feedItems } from '@/components/feed';
import { Header } from '@/components/header';
import { RootRow } from '@/components/root-row';
import { SkeletonRow } from '@/components/skeleton-row';
import { Text } from '@/components/text';
import { laneColor, Radius, Space, useTheme } from '@/constants/theme';
import { useAccount } from '@/lib/account';
import { api, ApiError, nextCursor } from '@/lib/client';
import { compact } from '@/lib/display';
import { notify } from '@/lib/haptics';
import { openInBrowser, openLink, websiteUrl } from '@/lib/links';
import { useNow } from '@/lib/now';
import { retryUnlessMissing } from '@/lib/query-client';
import { feedRows } from '@/lib/timeline';
import { toast } from '@/lib/toast';
import type { OrganizationPage } from '@/lib/types';
import { useCommitHandlers } from '@/lib/use-commit-handlers';

type Tab = 'commits' | 'mentions';

const Tabs: { key: Tab; label: string }[] = [
  { key: 'commits', label: 'Commits' },
  { key: 'mentions', label: 'Mentions' },
];

/**
 * A GitHub organization's page, as the web shows it: who it is, who follows and runs it, what its members posted as
 * it, and every commit that mentions it.
 */
export default function OrganizationScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const account = useAccount();
  const queryClient = useQueryClient();
  const handlers = useCommitHandlers();
  const now = useNow();
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const [tab, setTab] = useState<Tab>('commits');
  const [refreshing, setRefreshing] = useState(false);
  const signedIn = account.status === 'signed-in';

  const org = useQuery({ queryKey: ['organization', handle], queryFn: () => api.organization(handle), staleTime: 5 * 60_000, retry: retryUnlessMissing });

  const commits = useInfiniteQuery({
    queryKey: [tab === 'commits' ? 'organization-commits' : 'organization-mentions', handle],
    queryFn: ({ pageParam }) => (tab === 'commits' ? api.organizationCommits(handle, pageParam) : api.organizationMentions(handle, pageParam)),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => nextCursor(last),
  });

  // Optimistic, as following a person is: the button and the count move at once and move back if the server refuses.
  const follow = useMutation({
    mutationFn: (isFollowing: boolean) => (isFollowing ? api.unfollowOrganization(handle) : api.followOrganization(handle)),
    onMutate: (isFollowing) => {
      queryClient.setQueryData<OrganizationPage>(['organization', handle], (data) => (data ? { ...data, is_following: !isFollowing, followers_count: Math.max(0, (data.followers_count ?? 0) + (isFollowing ? -1 : 1)) } : data));
    },
    onError: (error, isFollowing) => {
      queryClient.setQueryData<OrganizationPage>(['organization', handle], (data) => (data ? { ...data, is_following: isFollowing, followers_count: Math.max(0, (data.followers_count ?? 0) + (isFollowing ? 1 : -1)) } : data));
      notify('error');
      Alert.alert(error instanceof ApiError ? error.firstError() : 'fatal: could not follow.');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organization', handle] });
      queryClient.invalidateQueries({ queryKey: ['log', 'following'] });
    },
  });

  // Only the first claim makes an admin, and only for someone GitHub lists as a public member; the server says why not.
  const claim = useMutation({
    mutationFn: () => api.claimOrganization(handle),
    onSuccess: () => {
      toast(`You claimed @${handle}.`);
      queryClient.invalidateQueries({ queryKey: ['organization', handle] });
      queryClient.invalidateQueries({ queryKey: ['me'] });
    },
    onError: (error) => {
      notify('error');
      Alert.alert(`Couldn't claim @${handle}`, error instanceof ApiError ? error.firstError() : 'fatal: something went wrong.');
      queryClient.invalidateQueries({ queryKey: ['organization', handle] });
    },
  });

  const list = useMemo(() => commits.data?.pages.flatMap((page) => page.data) ?? [], [commits.data]);
  const items = useMemo<FeedItem[]>(() => feedItems(feedRows(list, now)), [list, now]);

  const refresh = async () => {
    setRefreshing(true);

    try {
      await Promise.all([org.refetch(), commits.refetch()]);
    } finally {
      setRefreshing(false);
    }
  };

  const data = org.data;
  // An organization without a color of its own is drawn in /dev/null's blue, as on the web.
  const lane = data?.lane ? laneColor(theme, data.lane) : theme.primary;
  const followers = data?.followers_count;
  const admins = data?.admins ?? [];

  const header = (
    <View style={{ backgroundColor: theme.surface }}>
      {org.isError && !data && <EmptyState fatal={org.error.message} action="Try again" onAction={() => org.refetch()} />}

      {data && (
        <View style={styles.header}>
          <View style={styles.top}>
            <View style={[styles.ring, { backgroundColor: lane }]}>
              <View style={[styles.ringGap, { backgroundColor: theme.surface }]}>
                <Avatar user={{ name: data.name, handle: data.handle, avatar_url: data.avatar_url }} size={80} square />
              </View>
            </View>
            {signedIn && (
              <Button
                title={data.is_following ? 'Unfollow' : 'Follow'}
                variant={data.is_following ? 'outline' : 'primary'}
                size="sm"
                busy={follow.isPending}
                onPress={() => follow.mutate(data.is_following)}
                accessibilityHint={data.is_following ? `Unfollows @${data.handle}` : `Follows @${data.handle}`}
              />
            )}
          </View>

          <View style={styles.names}>
            <Text variant="title">{data.name || data.handle}</Text>
            <View style={styles.handle}>
              <View style={[styles.dot, { backgroundColor: lane }]} />
              <Text variant="mono" muted numberOfLines={1} style={styles.shrink}>@{data.handle}</Text>
              <View style={[styles.chip, { backgroundColor: theme.wash }]}>
                <Text variant="small" muted style={styles.chipText}>Organization</Text>
              </View>
            </View>
          </View>

          {data.bio ? <BioText text={data.bio} /> : null}

          <View style={styles.facts}>
            {data.location ? <Fact icon={<MapPin size={14} color={theme.inkMuted} strokeWidth={2} />} label={data.location} /> : null}
            {data.website ? <Fact icon={<LinkIcon size={14} color={theme.inkMuted} strokeWidth={2} />} label={data.website.replace(/^https?:\/\//, '')} onPress={() => openLink(websiteUrl(data.website!))} /> : null}
            <Fact icon={<Terminal size={14} color={theme.inkMuted} strokeWidth={2} />} label={`github.com/${data.handle}`} onPress={() => openLink(data.github_url)} />
            {/* Members and colors are managed on the web, where the session can prove who is asking. */}
            {data.settings_url ? <Fact icon={<Settings size={14} color={theme.inkMuted} strokeWidth={2} />} label="Manage on dev-null.sh" onPress={() => openInBrowser(data.settings_url)} /> : null}
          </View>

          {typeof followers === 'number' && (
            <View style={styles.count} accessibilityLabel={`${followers} ${followers === 1 ? 'follower' : 'followers'}`}>
              <Text variant="monoMedium">{compact(followers)}</Text>
              <Text variant="small" muted>{followers === 1 ? 'follower' : 'followers'}</Text>
            </View>
          )}

          {admins.length > 0 && (
            <View style={styles.admins}>
              <Text variant="mono" muted style={styles.tiny}>{admins.length === 1 ? 'admin' : 'admins'}</Text>
              <View style={styles.adminFaces}>
                {admins.slice(0, 6).map((admin) => (
                  <Pressable key={String(admin.id)} onPress={() => router.push({ pathname: '/users/[username]', params: { username: admin.handle } })} hitSlop={4} accessibilityRole="button" accessibilityLabel={`@${admin.handle}, admin`}>
                    <Avatar user={admin} size={28} />
                  </Pressable>
                ))}
                {admins.length > 6 && <Text variant="mono" muted style={styles.tiny}>+{admins.length - 6}</Text>}
              </View>
            </View>
          )}

          {signedIn && data.can_claim && (
            <View style={[styles.claim, { borderColor: `${theme.primary}40`, backgroundColor: theme.primarySoft }]}>
              <View style={styles.claimIcon}>
                <Flag size={18} color={theme.primary} strokeWidth={2} />
              </View>
              <View style={styles.claimText}>
                <Text variant="name">Nobody has claimed @{data.handle} yet</Text>
                <Text variant="small">This page is waiting for its team. A member of {data.name || data.handle} on GitHub can claim it, then post as the organization and add teammates.</Text>
                <Button title="Claim" size="sm" busy={claim.isPending} onPress={() => claim.mutate()} style={styles.claimButton} />
              </View>
            </View>
          )}
        </View>
      )}

      {!data && org.isPending && (
        <View style={styles.header}>
          <View style={[styles.ring, { backgroundColor: theme.wash }]} />
          <View style={[styles.skeletonBar, { backgroundColor: theme.wash, width: 160 }]} />
        </View>
      )}

      <View style={[styles.tabs, { borderTopColor: theme.hairline, borderBottomColor: theme.hairline }]}>
        {Tabs.map((option) => (
          <Pressable key={option.key} onPress={() => setTab(option.key)} style={styles.tab} accessibilityRole="tab" accessibilityState={{ selected: option.key === tab }}>
            <Text variant="nav" muted={option.key !== tab}>{option.label}</Text>
            <View style={[styles.underline, { backgroundColor: option.key === tab ? lane : 'transparent' }]} />
          </Pressable>
        ))}
      </View>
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
            <Text variant="mono" style={styles.title}>@{handle}</Text>
          </View>
        }
      />
      <Feed
        items={items}
        viewerId={account.user?.id}
        handlers={handlers}
        ListHeaderComponent={header}
        contentContainerStyle={{ paddingBottom: insets.bottom }}
        onEndReached={() => {
          if (commits.hasNextPage && !commits.isFetchingNextPage) {
            commits.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.6}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={theme.inkMuted} />}
        ListEmptyComponent={
          commits.isPending ? (
            <View>
              {Array.from({ length: 3 }, (_, i) => (
                <SkeletonRow key={i} />
              ))}
            </View>
          ) : commits.isError ? (
            <EmptyState fatal={commits.error.message} action="Try again" onAction={() => commits.refetch()} />
          ) : tab === 'mentions' ? (
            <EmptyState fatal={`$ git log --grep=@${handle}`}>{`Nobody has mentioned @${handle} yet. Mention it in a commit and it shows up here.`}</EmptyState>
          ) : (
            <EmptyState fatal="fatal: no commits yet">{`@${handle} hasn't committed anything yet.`}</EmptyState>
          )
        }
        ListFooterComponent={
          commits.isFetchingNextPage ? <SkeletonRow /> : list.length > 0 && !commits.hasNextPage ? <RootRow>{tab === 'mentions' ? `That's the first commit mentioning @${handle}.` : `That's @${handle}'s first commit.`}</RootRow> : null
        }
      />
    </View>
  );
}

function Fact({ icon, label, onPress }: { icon: ReactNode; label: string; onPress?: () => void }) {
  const theme = useTheme();

  return (
    <Pressable onPress={onPress} disabled={!onPress} style={styles.fact} accessibilityLabel={label}>
      <View style={styles.factIcon}>{icon}</View>
      <Text variant="small" color={onPress ? theme.primary : theme.inkMuted} numberOfLines={1} style={styles.shrink}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: -8 },
  back: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15 },
  header: { paddingHorizontal: Space.gutter, paddingTop: 24, paddingBottom: 16, gap: 16 },
  top: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  ring: { width: 92, height: 92, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  ringGap: { width: 88, height: 88, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  names: { gap: 4 },
  handle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: Radius.full },
  shrink: { flexShrink: 1 },
  chip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.sm },
  chipText: { fontSize: 12, lineHeight: 16 },
  tiny: { fontSize: 12, lineHeight: 16 },
  facts: { gap: 6 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  factIcon: { width: 16, alignItems: 'center' },
  count: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  admins: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  adminFaces: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  claim: { flexDirection: 'row', gap: 12, padding: 14, borderWidth: 1, borderRadius: Radius.lg, borderCurve: 'continuous' },
  claimIcon: { paddingTop: 2 },
  claimText: { flex: 1, gap: 4 },
  claimButton: { alignSelf: 'flex-start', marginTop: 6 },
  skeletonBar: { height: 14, borderRadius: Radius.sm },
  tabs: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, alignItems: 'center', paddingTop: 14, gap: 10 },
  underline: { height: 3, width: 64, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
});
