import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Flame } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Space, useTheme } from '@/constants/theme';
import { api } from '@/lib/client';

/**
 * What people are committing about right now, as the web's Hot topics aside lists it: a headline each, with a short
 * recap while it is fresh. Nothing shows while there are none, or on a server without them.
 */
export function HotTopics() {
  const theme = useTheme();
  const router = useRouter();
  const topics = useQuery({ queryKey: ['headlines'], queryFn: () => api.headlines(), staleTime: 5 * 60_000, retry: false });

  if (!topics.data || topics.data.length === 0) {
    return null;
  }

  return (
    <View accessibilityLabel="Hot topics">
      <View style={styles.heading}>
        <Flame size={14} color={theme.warning} strokeWidth={2} />
        <Text variant="mono" muted style={styles.tiny}>hot topics</Text>
      </View>
      {topics.data.map((topic) => (
        <Pressable
          key={topic.id}
          onPress={() => router.push({ pathname: '/headlines/[id]', params: { id: topic.id, name: topic.name } })}
          style={({ pressed }) => [styles.row, { borderBottomColor: theme.hairline }, pressed && { backgroundColor: theme.wash }]}
          accessibilityRole="button"
          accessibilityLabel={topic.name}
          accessibilityHint="Opens the commits about it">
          <Text variant="name" numberOfLines={2}>{topic.name}</Text>
          {topic.summary ? <Text variant="small" muted numberOfLines={3}>{topic.summary}</Text> : null}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: Space.gutter, paddingTop: 16, paddingBottom: 6 },
  tiny: { fontSize: 12, lineHeight: 16 },
  row: { paddingHorizontal: Space.gutter, paddingVertical: 12, gap: 4, borderBottomWidth: StyleSheet.hairlineWidth },
});
