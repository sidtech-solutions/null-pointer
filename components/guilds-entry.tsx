import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ChevronRight, Hash } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Space, useTheme } from '@/constants/theme';
import { api, ApiError } from '@/lib/client';
import { missedLabel } from '@/lib/guilds';

/**
 * The way into guilds: the ones the user joined, with what they missed in each, and the directory. Guilds are a
 * preview upstream, so nothing shows until the server answers the directory for this account.
 */
export function GuildsEntry() {
  const theme = useTheme();
  const router = useRouter();

  const available = useQuery({
    queryKey: ['guilds-available'],
    queryFn: async () => {
      try {
        await api.guilds();

        return true;
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          return false;
        }

        throw error;
      }
    },
    staleTime: 60 * 60_000,
    retry: false,
  });

  const joined = useQuery({ queryKey: ['joined-guilds'], queryFn: () => api.joinedGuilds(), enabled: available.data === true, staleTime: 60_000, retry: false });

  if (available.data !== true) {
    return null;
  }

  return (
    <View accessibilityLabel="Guilds">
      <View style={styles.heading}>
        <Hash size={14} color={theme.inkMuted} strokeWidth={2} />
        <Text variant="mono" muted style={styles.tiny}>guilds</Text>
      </View>
      {(joined.data ?? []).slice(0, 8).map((guild) => {
        const missed = missedLabel(guild.missed_commits);

        return (
          <Pressable key={guild.handle} onPress={() => router.push({ pathname: '/guilds/[handle]', params: { handle: guild.handle } })} style={({ pressed }) => [styles.row, { borderBottomColor: theme.hairline }, pressed && { backgroundColor: theme.wash }]} accessibilityRole="button" accessibilityLabel={`${guild.name || guild.handle}${missed ? `, ${missed} missed` : ''}`}>
            <Text style={styles.emoji}>{guild.emoji || '#'}</Text>
            <View style={styles.column}>
              <Text variant="name" numberOfLines={1}>{guild.name || guild.handle}</Text>
              <Text variant="mono" muted numberOfLines={1} style={styles.tiny}>#{guild.handle}</Text>
            </View>
            {missed && (
              <View style={[styles.badge, { backgroundColor: theme.primary }]}>
                <Text variant="mono" color={theme.primaryInk} style={styles.tiny}>{missed}</Text>
              </View>
            )}
          </Pressable>
        );
      })}
      <Pressable onPress={() => router.push('/guilds')} style={({ pressed }) => [styles.row, { borderBottomColor: theme.hairline }, pressed && { backgroundColor: theme.wash }]} accessibilityRole="button">
        <View style={styles.column}>
          <Text variant="small" color={theme.primary}>Browse guilds</Text>
          <Text variant="small" muted>Public groups around a hashtag, each with a board.</Text>
        </View>
        <ChevronRight size={16} color={theme.inkMuted} strokeWidth={2} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: Space.gutter, paddingTop: 16, paddingBottom: 6 },
  tiny: { fontSize: 12, lineHeight: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: Space.gutter, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  emoji: { fontSize: 20, lineHeight: 26, width: 28, textAlign: 'center' },
  column: { flex: 1, gap: 2 },
  badge: { minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
});
