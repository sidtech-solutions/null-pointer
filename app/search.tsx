import { FlashList } from '@shopify/flash-list';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, ChevronLeft, X } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { CommitRow } from '@/components/commit-row';
import { EmptyState } from '@/components/empty-state';
import { FollowButton } from '@/components/follow-button';
import { GuildsEntry } from '@/components/guilds-entry';
import { Header } from '@/components/header';
import { HotTopics } from '@/components/hot-topics';
import { LiveBadge } from '@/components/live-badge';
import { Text } from '@/components/text';
import { laneColor, Radius, Space, useTheme } from '@/constants/theme';
import { useAccount } from '@/lib/account';
import { api } from '@/lib/client';
import type { Commit, Organization, SuggestedUser, User } from '@/lib/types';
import { useCommitHandlers } from '@/lib/use-commit-handlers';

const FewCommits = 5;
const AllCommits = 100;

type Row =
  | { type: 'heading'; key: string; label: string }
  | { type: 'user'; key: string; user: SuggestedUser }
  | { type: 'organization'; key: string; organization: Organization }
  | { type: 'commit'; key: string; commit: Commit }
  | { type: 'more'; key: string }
  | { type: 'note'; key: string; text: string };

/**
 * Find a developer or an organization by name or handle, or commits by meaning,
 * as the web's dialog does: people first, then organizations, then the most
 * relevant commits, with a way to see them all. Signed, so mutes and blocks apply.
 */
export default function SearchScreen() {
  const theme = useTheme();
  const router = useRouter();
  const account = useAccount();
  const handlers = useCommitHandlers();
  // A tapped hashtag opens the search filled in; its "#" stays out of the link, where it would cut the rest off.
  const { q, tag } = useLocalSearchParams<{ q?: string; tag?: string }>();
  const asked = (tag ? `#${tag}` : (q ?? '')).trim();
  const [text, setText] = useState(asked);
  const [term, setTerm] = useState(asked);
  const [all, setAll] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setTerm(text.trim());
      setAll(false);
    }, 400);

    return () => clearTimeout(timer);
  }, [text]);

  const people = useQuery({
    queryKey: ['profile-search', term],
    queryFn: () => api.searchProfiles(term),
    enabled: term !== '',
    staleTime: 60_000,
  });

  // Commit search is by meaning and limited to 15 a minute, so it waits for three characters and the pause above.
  const longEnough = Array.from(term).length >= 3;
  const commits = useQuery({
    queryKey: ['commit-search', term],
    queryFn: () => api.searchCommits(term, AllCommits),
    enabled: longEnough,
    staleTime: 5 * 60_000,
    retry: false,
  });

  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];

    if (people.data && people.data.users.length > 0) {
      out.push({ type: 'heading', key: 'h-people', label: 'Developers' });
      people.data.users.forEach((user) => out.push({ type: 'user', key: `u-${user.id ?? user.handle}`, user }));
    }

    if (people.data && people.data.organizations.length > 0) {
      out.push({ type: 'heading', key: 'h-organizations', label: 'Organizations' });
      people.data.organizations.forEach((organization) => out.push({ type: 'organization', key: `o-${organization.handle}`, organization }));
    }

    if (longEnough) {
      if (commits.data && commits.data.length > 0) {
        out.push({ type: 'heading', key: 'h-commits', label: all ? 'Matching commits' : 'Most relevant commits' });
        (all ? commits.data : commits.data.slice(0, FewCommits)).forEach((commit) => out.push({ type: 'commit', key: `c-${commit.id}`, commit }));

        if (!all && commits.data.length > FewCommits) {
          out.push({ type: 'more', key: 'more' });
        }
      } else if (commits.isError) {
        out.push({ type: 'note', key: 'commits-error', text: commits.error.message });
      }
    } else if (term !== '') {
      out.push({ type: 'note', key: 'short', text: 'Type three characters or more to search commits by meaning.' });
    }

    return out;
  }, [people.data, commits.data, commits.isError, commits.error, longEnough, term, all]);

  const openUser = (user: Pick<User, 'handle'>) => router.push({ pathname: '/users/[username]', params: { username: user.handle } });
  const searching = term !== '' && (people.isPending || (longEnough && commits.isPending));
  const nothing = term !== '' && !searching && rows.length === 0;

  return (
    <View style={[styles.screen, { backgroundColor: theme.surface }]}>
      <Header
        title={
          <View style={styles.titleRow}>
            <Pressable onPress={() => router.back()} hitSlop={8} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
              <ChevronLeft size={24} color={theme.ink} strokeWidth={2} />
            </Pressable>
            <Text variant="name" style={styles.title}>Search</Text>
          </View>
        }
      />

      <View style={[styles.searchRow, { borderBottomColor: theme.hairline }]}>
        <View style={[styles.search, { backgroundColor: theme.wash }]}>
          <Text variant="mono" muted>$ grep</Text>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="a developer, an organization, or a topic"
            placeholderTextColor={theme.inkMuted}
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            maxLength={100}
            style={[styles.input, { color: theme.ink }]}
            accessibilityLabel="Search developers, organizations and commits"
          />
          {text !== '' && (
            <Pressable onPress={() => setText('')} hitSlop={14} accessibilityRole="button" accessibilityLabel="Clear search">
              <X size={16} color={theme.inkMuted} strokeWidth={2} />
            </Pressable>
          )}
        </View>
      </View>

      <FlashList
        data={rows}
        keyExtractor={(row) => row.key}
        getItemType={(row) => row.type}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          switch (item.type) {
            case 'heading':
              return (
                <Text variant="mono" muted style={styles.heading}>{item.label}</Text>
              );
            case 'user':
              return (
                <Pressable onPress={() => openUser(item.user)} style={({ pressed }) => [styles.row, { borderBottomColor: theme.hairline }, pressed && { backgroundColor: theme.wash }]} accessibilityRole="button" accessibilityLabel={`@${item.user.handle}`}>
                  <Avatar user={item.user} size={40} lane={laneColor(theme, item.user.lane)} />
                  <View style={styles.column}>
                    <View style={styles.meta}>
                      <Text variant="name" numberOfLines={1} style={styles.shrink}>{item.user.name || item.user.handle}</Text>
                      {item.user.live && <LiveBadge stream={item.user.live} />}
                    </View>
                    <Text variant="mono" muted numberOfLines={1}>@{item.user.handle}{item.user.follows_you ? ' · follows you' : ''}</Text>
                    {item.user.bio ? <Text variant="small" numberOfLines={2}>{item.user.bio}</Text> : null}
                  </View>
                  {String(item.user.id) !== String(account.user?.id) && <FollowButton username={item.user.handle} isFollowing={item.user.is_followed === true} />}
                </Pressable>
              );
            case 'organization':
              return (
                <Pressable onPress={() => router.push({ pathname: '/orgs/[handle]', params: { handle: item.organization.handle } })} style={({ pressed }) => [styles.row, { borderBottomColor: theme.hairline }, pressed && { backgroundColor: theme.wash }]} accessibilityRole="button" accessibilityLabel={`@${item.organization.handle}, organization`}>
                  <Avatar user={item.organization} size={40} square lane={item.organization.lane ? laneColor(theme, item.organization.lane) : theme.primary} />
                  <View style={styles.column}>
                    <Text variant="name" numberOfLines={1}>{item.organization.name || item.organization.handle}</Text>
                    <Text variant="mono" muted numberOfLines={1}>@{item.organization.handle}{item.organization.is_followed ? ' · following' : ''}</Text>
                    {item.organization.bio ? <Text variant="small" numberOfLines={2}>{item.organization.bio}</Text> : null}
                  </View>
                </Pressable>
              );
            case 'commit':
              return <CommitRow commit={item.commit} continuesNext={false} viewerId={account.user?.id} handlers={handlers} />;
            case 'more':
              return (
                <Pressable onPress={() => setAll(true)} style={({ pressed }) => [styles.more, pressed && { backgroundColor: theme.wash }]} accessibilityRole="button">
                  <Text variant="small" color={theme.primary}>See all matching commits</Text>
                  <ArrowRight size={14} color={theme.primary} strokeWidth={2} />
                </Pressable>
              );
            case 'note':
              return (
                <Text variant="small" muted style={styles.note}>{item.text}</Text>
              );
          }
        }}
        ListEmptyComponent={
          term === '' ? (
            <View>
              <View style={styles.hint}>
                <Text variant="small" muted style={styles.hintText}>A name or handle finds developers and organizations. A few words find commits about that, by meaning.</Text>
              </View>
              <HotTopics />
              <GuildsEntry />
            </View>
          ) : searching ? (
            <View style={styles.hint}>
              <ActivityIndicator color={theme.inkMuted} />
            </View>
          ) : people.isError && commits.isError ? (
            <EmptyState fatal={people.error.message} action="Try again" onAction={() => { people.refetch(); commits.refetch(); }} />
          ) : nothing ? (
            <EmptyState fatal={`fatal: nothing matches '${term}'`} />
          ) : null
        }
        ListFooterComponent={rows.length > 0 && searching ? <ActivityIndicator color={theme.inkMuted} style={styles.footer} /> : null}
      />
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
  heading: { fontSize: 12, lineHeight: 16, paddingHorizontal: Space.gutter, paddingTop: 16, paddingBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: Space.gutter, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  column: { flex: 1, gap: 2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  shrink: { flexShrink: 1 },
  more: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: Space.gutter, paddingVertical: 14 },
  note: { paddingHorizontal: Space.gutter, paddingVertical: 12 },
  hint: { paddingVertical: 32, paddingHorizontal: Space.gutterWide, alignItems: 'center' },
  hintText: { textAlign: 'center' },
  footer: { paddingVertical: 16 },
});
