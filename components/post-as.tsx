import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Text } from '@/components/text';
import { laneColor, Radius, useTheme } from '@/constants/theme';
import type { MemberOrganization, User } from '@/lib/types';

/**
 * Who a commit goes out as, as the web's Post as menu picks it: the user, or an organization they are a member of.
 * Null stands for the user.
 */
export function PostAs({ user, organizations, value, onChange, disabled = false }: { user: User; organizations: MemberOrganization[]; value: string | null; onChange: (handle: string | null) => void; disabled?: boolean }) {
  const theme = useTheme();
  const choices: { handle: string | null; who: Pick<User, 'handle' | 'name' | 'avatar_url'>; lane: string }[] = [
    { handle: null, who: user, lane: laneColor(theme, user.lane) },
    ...organizations.map((organization) => ({ handle: organization.handle, who: organization, lane: organization.lane ? laneColor(theme, organization.lane) : theme.primary })),
  ];

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Post as">
      <Text variant="mono" muted style={styles.label}>post as</Text>
      {choices.map((choice) => {
        const selected = choice.handle === value;

        return (
          <Pressable
            key={choice.handle ?? '@me'}
            onPress={() => onChange(choice.handle)}
            disabled={disabled}
            hitSlop={{ top: 6, bottom: 6 }}
            style={({ pressed }) => [styles.chip, { borderColor: selected ? choice.lane : theme.rail, backgroundColor: pressed ? theme.wash : selected ? `${choice.lane}1a` : theme.surface }]}
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled }}
            accessibilityLabel={`@${choice.who.handle}`}>
            <Avatar user={choice.who} size={20} square={choice.handle !== null} />
            <Text variant="mono" color={selected ? theme.ink : theme.inkMuted} numberOfLines={1} style={styles.handle}>@{choice.who.handle}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontSize: 12, lineHeight: 16 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 32, paddingLeft: 6, paddingRight: 10, borderWidth: 1, borderRadius: Radius.full },
  handle: { fontSize: 13, lineHeight: 18, maxWidth: 160 },
});
