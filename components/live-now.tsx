import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Radio } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { platformName } from '@/components/live-badge';
import { Text } from '@/components/text';
import { Radius, Space, useTheme } from '@/constants/theme';
import { useAccount } from '@/lib/account';
import { api } from '@/lib/client';
import { openLink } from '@/lib/links';
import { useNow } from '@/lib/now';

/**
 * A few of the people the user follows who are streaming right now, as the web's Live now aside shows them. The face
 * opens the profile, the rest of the row the stream. Nothing shows while nobody is live.
 */
export function LiveNow() {
  const theme = useTheme();
  const router = useRouter();
  const account = useAccount();
  const now = useNow();
  const live = useQuery({ queryKey: ['live-following'], queryFn: () => api.liveFollowing(), enabled: account.status === 'signed-in', staleTime: 2 * 60_000, retry: false });
  // A stream that has run out since it was fetched is not live anymore, whatever the cache says.
  const people = (live.data ?? []).filter((user) => user.live && (!user.live.ends_at || Date.parse(user.live.ends_at) > now));

  if (people.length === 0) {
    return null;
  }

  return (
    <View style={[styles.wrap, { borderBottomColor: theme.hairline, backgroundColor: theme.surface }]} accessibilityLabel="Live now">
      <View style={styles.heading}>
        <Radio size={14} color={theme.live} strokeWidth={2} />
        <Text variant="mono" muted style={styles.tiny}>live now</Text>
      </View>
      {people.map((user) => (
        <Pressable key={String(user.id)} onPress={() => openLink(user.live!.url)} style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.wash }]} accessibilityRole="link" accessibilityLabel={`${user.name || user.handle} is live on ${platformName(user.live!.platform)}. Opens the stream`}>
          <Pressable onPress={() => router.push({ pathname: '/users/[username]', params: { username: user.handle } })} hitSlop={4} accessibilityRole="button" accessibilityLabel={`@${user.handle}'s profile`}>
            <Avatar user={user} size={36} lane={theme.live} />
          </Pressable>
          <View style={styles.column}>
            <Text variant="name" numberOfLines={1}>{user.name || user.handle}</Text>
            <Text variant="mono" muted numberOfLines={1} style={styles.tiny}>@{user.handle} · on {platformName(user.live!.platform)}</Text>
          </View>
          <View style={[styles.watch, { backgroundColor: theme.live }]}>
            <Text variant="monoMedium" color={theme.liveInk} style={styles.tiny}>WATCH</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingBottom: 4, borderBottomWidth: StyleSheet.hairlineWidth },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: Space.gutter, paddingTop: 12, paddingBottom: 4 },
  tiny: { fontSize: 12, lineHeight: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: Space.gutter, paddingVertical: 6 },
  column: { flex: 1, gap: 2 },
  watch: { height: 24, paddingHorizontal: 8, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
});
