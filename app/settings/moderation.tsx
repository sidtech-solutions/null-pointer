import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { Header } from '@/components/header';
import { SettingsHeading } from '@/components/settings-heading';
import { Text } from '@/components/text';
import { Radius, Space, useTheme } from '@/constants/theme';
import { api } from '@/lib/client';
import { useNow } from '@/lib/now';

function day(iso: string): string {
  const date = new Date(iso);

  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

/** The user's own timeouts and bans, as their profile on the web shows them to them alone. */
export default function ModerationHistoryScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const now = useNow();
  const history = useQuery({ queryKey: ['moderation-history'], queryFn: () => api.moderationHistory(), staleTime: 60_000 });
  const timeouts = history.data?.timeouts ?? [];
  const bans = history.data?.bans ?? [];

  return (
    <View style={[styles.screen, { backgroundColor: theme.shell }]}>
      <Header
        title={
          <View style={styles.titleRow}>
            <Pressable onPress={() => router.back()} hitSlop={8} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
              <ChevronLeft size={24} color={theme.ink} strokeWidth={2} />
            </Pressable>
            <Text variant="name" style={styles.title}>Moderation history</Text>
          </View>
        }
      />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Space.gutterWide }]}
        refreshControl={
          <RefreshControl
            refreshing={history.isFetching && !history.isPending}
            onRefresh={() => {
              history.refetch();
            }}
            tintColor={theme.inkMuted}
          />
        }>
        <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.hairline }]}>
          <SettingsHeading title="Timeouts and bans" description="What moderators have done about your account. Only you can see this; a timeout pauses posting until it ends." />

          {history.isPending && (
            <View style={styles.loading}>
              <ActivityIndicator color={theme.inkMuted} />
            </View>
          )}

          {history.isError && <EmptyState fatal={history.error.message} action="Try again" onAction={() => history.refetch()} />}

          {history.data && timeouts.length === 0 && bans.length === 0 && <Text variant="mono" muted>$ git log --grep=timeout{'\n'}nothing here. Your record is clean.</Text>}

          {bans.map((ban, index) => (
            <View key={`ban-${ban.id}`} style={[styles.entry, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.hairline }]}>
              <View style={styles.entryHead}>
                <View style={[styles.chip, { backgroundColor: theme.destructiveSoft }]}>
                  <Text variant="mono" color={theme.destructive} style={styles.tiny}>ban</Text>
                </View>
                <Text variant="small" muted style={styles.tiny}>{day(ban.banned_at)}</Text>
              </View>
              <Text>
                <Text variant="mono" muted>reason: </Text>
                {ban.reason}
              </Text>
            </View>
          ))}

          {timeouts.map((timeout, index) => {
            const active = Date.parse(timeout.ends_at) > now;

            return (
              <View key={`timeout-${timeout.id}`} style={[styles.entry, (index > 0 || bans.length > 0) && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.hairline }]}>
                <View style={styles.entryHead}>
                  <View style={[styles.chip, { backgroundColor: active ? theme.destructiveSoft : theme.wash }]}>
                    <Text variant="mono" color={active ? theme.destructive : theme.inkMuted} style={styles.tiny}>{active ? 'timeout · active' : 'timeout'}</Text>
                  </View>
                  <Text variant="small" muted style={styles.tiny}>{timeout.duration}</Text>
                </View>
                <Text>
                  <Text variant="mono" muted>reason: </Text>
                  {timeout.reason}
                </Text>
                <Text variant="small" muted style={styles.tiny}>
                  {day(timeout.started_at)} to {day(timeout.ends_at)}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: -8 },
  back: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16 },
  content: { padding: Space.gutter, gap: 12 },
  section: { padding: Space.gutter, gap: 12, borderRadius: Radius.lg, borderWidth: StyleSheet.hairlineWidth },
  loading: { paddingVertical: 24, alignItems: 'center' },
  entry: { gap: 6, paddingTop: 12 },
  entryHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.full },
  tiny: { fontSize: 12, lineHeight: 16 },
});
