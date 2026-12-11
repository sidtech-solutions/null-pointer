import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { LiveBadge } from '@/components/live-badge';
import { Text } from '@/components/text';
import { laneColor, Radius, Space, useTheme } from '@/constants/theme';
import type { User } from '@/lib/types';

/** One person in a list: face, name, handle and bio, with room on the right for a button or a tag. */
export function PersonRow({ user, tag, right, onPress }: { user: User; /** A word beside the name, like "Moderator" or "Follows you". */ tag?: string | null; right?: ReactNode; onPress?: () => void }) {
  const theme = useTheme();

  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.row, { borderBottomColor: theme.hairline }, pressed && { backgroundColor: theme.wash }]} accessibilityRole="button" accessibilityLabel={`@${user.handle}`}>
      <Avatar user={user} size={40} lane={laneColor(theme, user.lane)} />
      <View style={styles.column}>
        <View style={styles.names}>
          <Text variant="name" numberOfLines={1} style={styles.shrink}>{user.name || user.handle}</Text>
          {user.live && <LiveBadge stream={user.live} />}
          {tag ? (
            <View style={[styles.chip, { backgroundColor: theme.wash }]}>
              <Text variant="small" muted style={styles.chipText}>{tag}</Text>
            </View>
          ) : null}
        </View>
        <Text variant="mono" muted numberOfLines={1}>@{user.handle}</Text>
        {user.bio ? <Text variant="small" numberOfLines={2}>{user.bio}</Text> : null}
      </View>
      {right}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: Space.gutter, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  column: { flex: 1, gap: 2 },
  names: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  shrink: { flexShrink: 1 },
  chip: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: Radius.sm },
  chipText: { fontSize: 12, lineHeight: 16 },
});
