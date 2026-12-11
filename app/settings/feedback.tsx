import { useMutation } from '@tanstack/react-query';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { useRouter } from 'expo-router';
import { ArrowUpRight, Check, ChevronLeft } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, PixelRatio, Pressable, ScrollView, StyleSheet, Switch, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Header } from '@/components/header';
import { SettingsHeading } from '@/components/settings-heading';
import { Text } from '@/components/text';
import { Fonts, Radius, Space, useTheme } from '@/constants/theme';
import { api, ApiError } from '@/lib/client';
import { length, MaxLength } from '@/lib/display';
import { notify } from '@/lib/haptics';
import { environmentLine, type IssueCommand, issueEnvironment, IssueMinLength } from '@/lib/issues';
import { openInBrowser } from '@/lib/links';
import { AppName } from '@/lib/sign-in';

const Kinds: { command: IssueCommand; label: string; placeholder: string }[] = [
  { command: '/bug', label: 'Bug report', placeholder: 'What happened, and what did you expect instead?' },
  { command: '/feature', label: 'Feature request', placeholder: 'What should /dev/null do, and why would it help?' },
];

/**
 * A bug report or a feature request for /dev/null itself, opened on its GitHub as the web's /bug and /feature
 * commands open them: public, and credited to the reporter. The first line is the issue's title.
 */
export default function FeedbackScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const [command, setCommand] = useState<IssueCommand>('/bug');
  const [body, setBody] = useState('');
  const [withDetails, setWithDetails] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const kind = Kinds.find((option) => option.command === command) ?? Kinds[0];

  const environment = useMemo(
    () =>
      issueEnvironment({
        app: AppName,
        version: Constants.expoConfig?.version ?? null,
        os: [Device.osName, Device.osVersion].filter(Boolean).join(' '),
        width,
        height,
        pixelRatio: PixelRatio.get(),
        language: Intl.DateTimeFormat().resolvedOptions().locale,
        dark: theme.dark,
      }),
    [width, height, theme.dark],
  );

  const open = useMutation({
    mutationFn: () => api.createIssue(command, body.trim(), withDetails ? environment : {}),
    onSuccess: () => {
      notify('success');
      setBody('');
      setError(null);
    },
    onError: (exception) => {
      notify('error');
      // Whatever went wrong, the words stay in the field: nothing is lost to a GitHub outage.
      setError(exception instanceof ApiError ? exception.firstError() : 'fatal: could not open the issue. Your draft is safe.');
    },
  });

  const characters = length(body.trim());
  const canSend = characters >= IssueMinLength && length(body) <= MaxLength;
  const opened = open.isSuccess ? open.data : null;

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.screen, { backgroundColor: theme.shell }]}>
      <Header
        title={
          <View style={styles.titleRow}>
            <Pressable onPress={() => router.back()} hitSlop={8} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
              <ChevronLeft size={24} color={theme.ink} strokeWidth={2} />
            </Pressable>
            <Text variant="name" style={styles.title}>Feedback</Text>
          </View>
        }
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Space.gutterWide }]}>
        {opened && (
          <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.hairline }]}>
            <View style={styles.openedRow}>
              <Check size={20} color={theme.primary} strokeWidth={2} />
              <Text style={styles.shrink}>Opened{opened.number > 0 ? ` issue #${opened.number}` : ' the issue'}. Thank you.</Text>
            </View>
            {opened.url !== '' && (
              <Pressable onPress={() => openInBrowser(opened.url)} style={[styles.link, { borderColor: theme.hairline }]} accessibilityRole="link">
                <Text variant="nav">View it on GitHub</Text>
                <ArrowUpRight size={18} color={theme.inkMuted} strokeWidth={2} />
              </Pressable>
            )}
          </View>
        )}

        <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.hairline }]}>
          <SettingsHeading title="Tell /dev/null" description="This opens a public issue on /dev/null's GitHub, credited to your handle. It is about dev-null.sh itself, not about someone's commit: report those from the commit's menu." />

          <View style={[styles.segments, { borderColor: theme.rail }]} accessibilityRole="radiogroup">
            {Kinds.map((option) => (
              <Pressable key={option.command} onPress={() => setCommand(option.command)} style={[styles.segment, option.command === command && { backgroundColor: theme.wash }]} accessibilityRole="radio" accessibilityState={{ checked: option.command === command }}>
                <Text variant="nav" muted={option.command !== command}>{option.label}</Text>
              </Pressable>
            ))}
          </View>

          <TextInput
            value={body}
            onChangeText={(text) => {
              setBody(text);
              open.reset();
            }}
            multiline
            maxLength={MaxLength}
            editable={!open.isPending}
            placeholder={kind.placeholder}
            placeholderTextColor={theme.inkMuted}
            style={[styles.input, { color: theme.ink, borderColor: theme.rail }]}
            accessibilityLabel={kind.label}
          />
          <Text variant="small" muted style={styles.hint}>The first line becomes the title. At least {IssueMinLength} characters; ten issues a day.</Text>

          <View style={styles.toggleRow}>
            <View style={styles.shrink}>
              <Text variant="nav">Include device details</Text>
              <Text variant="small" muted style={styles.hint}>{environmentLine(environment)}</Text>
            </View>
            <Switch value={withDetails} onValueChange={setWithDetails} trackColor={{ true: theme.primary }} accessibilityLabel="Include device details" />
          </View>

          {error && <Text variant="small" color={theme.destructive}>{error}</Text>}

          <Button title={command === '/bug' ? 'Report bug' : 'Request feature'} size="lg" disabled={!canSend} busy={open.isPending} onPress={() => open.mutate()} />
        </View>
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
  segments: { flexDirection: 'row', borderWidth: 1, borderRadius: Radius.lg, padding: 2 },
  segment: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: Radius.md },
  input: { minHeight: 140, borderWidth: 1, borderRadius: Radius.md, padding: 10, fontFamily: Fonts.sans, fontSize: 15, lineHeight: 20, textAlignVertical: 'top' },
  hint: { fontSize: 12, lineHeight: 16 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  shrink: { flexShrink: 1, flex: 1 },
  openedRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, height: 44, borderWidth: 1, borderRadius: Radius.lg },
});
