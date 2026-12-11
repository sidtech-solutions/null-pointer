import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ChevronLeft, Radio } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Header } from '@/components/header';
import { platformName } from '@/components/live-badge';
import { SettingsHeading } from '@/components/settings-heading';
import { Text } from '@/components/text';
import { Fonts, Radius, Space, useTheme } from '@/constants/theme';
import { useAccount } from '@/lib/account';
import { api, ApiError } from '@/lib/client';
import { notify } from '@/lib/haptics';
import { openLink } from '@/lib/links';
import { useNow } from '@/lib/now';
import { toast } from '@/lib/toast';
import type { CurrentUser } from '@/lib/types';

/** The server takes 1 to 12 hours; these cover a short session to a long one, and fit one row on a phone. */
const Hours = [1, 2, 4, 6, 8, 12];

function until(iso: string): string {
  const date = new Date(iso);

  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/**
 * Go live, as on the web: share a YouTube or Twitch stream and the avatar gets a live marker that sends people to
 * it, for as long as chosen. End stream takes it away early.
 */
export default function LiveScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const account = useAccount();
  const queryClient = useQueryClient();
  const now = useNow();
  const me = useQuery({ queryKey: ['me'], queryFn: () => api.me(), enabled: account.status === 'signed-in' });
  const [url, setUrl] = useState('');
  const [hours, setHours] = useState(2);
  const [error, setError] = useState<string | null>(null);

  const stream = me.data?.user.live ?? null;
  const live = stream !== null && (!stream.ends_at || Date.parse(stream.ends_at) > now);

  const applied = (fresh: CurrentUser) => {
    queryClient.setQueryData(['me'], fresh);
    queryClient.invalidateQueries({ queryKey: ['profile', fresh.user.handle] });
    setError(null);
  };

  const failed = (exception: unknown, fallback: string) => {
    notify('error');
    setError(exception instanceof ApiError ? exception.firstError() : fallback);
  };

  const start = useMutation({
    mutationFn: () => api.goLive(url.trim(), hours),
    onSuccess: (fresh) => {
      applied(fresh);
      setUrl('');
      notify('success');
      toast('You are live.');
    },
    onError: (exception) => failed(exception, 'fatal: could not go live.'),
  });

  const end = useMutation({
    mutationFn: () => api.endLive(),
    onSuccess: (fresh) => {
      applied(fresh);
      toast('Stream ended.');
    },
    onError: (exception) => failed(exception, 'fatal: could not end the stream.'),
  });

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.screen, { backgroundColor: theme.shell }]}>
      <Header
        title={
          <View style={styles.titleRow}>
            <Pressable onPress={() => router.back()} hitSlop={8} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
              <ChevronLeft size={24} color={theme.ink} strokeWidth={2} />
            </Pressable>
            <Text variant="name" style={styles.title}>Go live</Text>
          </View>
        }
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Space.gutterWide }]}>
        {live && stream ? (
          <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.hairline }]}>
            <View style={styles.liveRow}>
              <Radio size={18} color={theme.live} strokeWidth={2} />
              <Text variant="name" style={styles.shrink}>You are live on {platformName(stream.platform)}</Text>
            </View>
            <Text variant="small" muted>{stream.ends_at && until(stream.ends_at) !== '' ? `Your avatar carries the live marker until ${until(stream.ends_at)}.` : 'Your avatar carries the live marker.'}</Text>
            <Pressable onPress={() => openLink(stream.url)} accessibilityRole="link">
              <Text variant="small" color={theme.primary} numberOfLines={1}>{stream.url}</Text>
            </Pressable>
            {error && <Text variant="small" color={theme.destructive}>{error}</Text>}
            <Button title="End stream" variant="outline" busy={end.isPending} onPress={() => end.mutate()} />
          </View>
        ) : (
          <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.hairline }]}>
            <SettingsHeading title="Go live" description="Share your YouTube or Twitch stream and your avatar gets a live marker that sends people to it, for as long as you choose." />
            <TextInput
              value={url}
              onChangeText={(text) => {
                setUrl(text);
                setError(null);
              }}
              placeholder="https://www.youtube.com/live/… or https://twitch.tv/…"
              placeholderTextColor={theme.inkMuted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              maxLength={2048}
              editable={!start.isPending}
              style={[styles.input, { color: theme.ink, borderColor: theme.rail }]}
              accessibilityLabel="Stream link"
            />
            <View style={styles.hoursRow} accessibilityRole="radiogroup" accessibilityLabel="For how long">
              <Text variant="mono" muted style={styles.tiny}>for</Text>
              {Hours.map((option) => (
                <Pressable key={option} onPress={() => setHours(option)} hitSlop={{ top: 6, bottom: 6 }} style={[styles.hour, { borderColor: option === hours ? theme.primary : theme.rail, backgroundColor: option === hours ? theme.primarySoft : theme.surface }]} accessibilityRole="radio" accessibilityState={{ checked: option === hours }} accessibilityLabel={option === 1 ? '1 hour' : `${option} hours`}>
                  <Text variant="mono" color={option === hours ? theme.primary : theme.inkMuted} style={styles.tiny}>{option}h</Text>
                </Pressable>
              ))}
            </View>
            {error && <Text variant="small" color={theme.destructive}>{error}</Text>}
            <Button title="Go live" disabled={url.trim() === ''} busy={start.isPending} onPress={() => start.mutate()} />
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: -8 },
  back: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16 },
  content: { padding: Space.gutter, gap: 12 },
  section: { padding: Space.gutter, gap: 12, borderRadius: Radius.lg, borderWidth: StyleSheet.hairlineWidth },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  shrink: { flexShrink: 1 },
  input: { height: 44, borderWidth: 1, borderRadius: Radius.md, paddingHorizontal: 10, fontFamily: Fonts.sans, fontSize: 15 },
  hoursRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  hour: { minWidth: 40, height: 32, paddingHorizontal: 8, borderWidth: 1, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  tiny: { fontSize: 12, lineHeight: 16 },
});
