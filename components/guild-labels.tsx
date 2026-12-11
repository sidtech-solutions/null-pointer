import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, useTheme } from '@/constants/theme';
import type { GuildBadge } from '@/lib/types';

/** The guilds a commit belongs to, as small labels that open their boards, with a note such as "because you joined". */
export function GuildLabels({ guilds, note, onOpen }: { guilds: GuildBadge[]; note?: string | null; onOpen?: (handle: string) => void }) {
  const theme = useTheme();

  if (guilds.length === 0) {
    return null;
  }

  return (
    <View style={styles.row}>
      {guilds.slice(0, 4).map((guild) => (
        <Pressable
          key={guild.handle}
          onPress={onOpen ? () => onOpen(guild.handle) : undefined}
          disabled={!onOpen}
          hitSlop={{ top: 8, bottom: 8 }}
          style={({ pressed }) => [styles.label, { backgroundColor: pressed ? theme.wash : theme.primarySoft }]}
          accessibilityRole="button"
          accessibilityLabel={`Guild ${guild.name || guild.handle}`}
          accessibilityHint="Opens its board">
          {guild.emoji ? <Text style={styles.emoji}>{guild.emoji}</Text> : null}
          <Text variant="mono" color={theme.primary} numberOfLines={1} style={styles.handle}>#{guild.handle}</Text>
        </Pressable>
      ))}
      {note ? <Text variant="mono" muted numberOfLines={1} style={styles.note}>{note}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, minHeight: 24 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 22, paddingHorizontal: 8, borderRadius: Radius.full },
  emoji: { fontSize: 12, lineHeight: 16 },
  handle: { fontSize: 12, lineHeight: 16, maxWidth: 160 },
  note: { fontSize: 12, lineHeight: 16, flexShrink: 1 },
});
