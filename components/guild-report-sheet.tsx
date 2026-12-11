import { useMutation } from '@tanstack/react-query';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { SheetKeyboardAvoidingView } from '@/components/sheet-keyboard-avoiding-view';
import { Text } from '@/components/text';
import { Fonts, Radius, Space, useTheme } from '@/constants/theme';
import { api, ApiError } from '@/lib/client';
import { notify } from '@/lib/haptics';
import type { GuildBadge } from '@/lib/types';

const DetailsMaxLength = 500;

/** A private report of a guild to the admins, as the web's Report button sends: what is wrong with it, in the reporter's words. */
export function GuildReportSheet({ guild, onClose }: { guild: GuildBadge | null; onClose: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string | null>(null);

  const send = useMutation({
    mutationFn: () => api.reportGuild(guild!.handle, details.trim()),
    onSuccess: () => notify('success'),
    onError: (exception) => {
      notify('error');
      setError(exception instanceof ApiError ? exception.firstError() : 'fatal: could not send the report.');
    },
  });

  const close = () => {
    setDetails('');
    setError(null);
    send.reset();
    onClose();
  };

  return (
    <Modal visible={guild !== null} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <SheetKeyboardAvoidingView behavior="padding" style={[styles.sheet, { backgroundColor: theme.surface, paddingBottom: insets.bottom, paddingTop: Platform.OS === 'android' ? insets.top : 0 }]}>
        {send.isSuccess ? (
          <View style={styles.form}>
            <View style={styles.receivedRow}>
              <Check size={20} color={theme.primary} strokeWidth={2} />
              <Text style={styles.shrink}>Report received. Admins will review it privately.</Text>
            </View>
            <Button title="Done" variant="outline" size="lg" onPress={close} />
          </View>
        ) : (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.form}>
            <View style={styles.heading}>
              <Text variant="section">Report #{guild?.handle}</Text>
              <Text variant="small" muted>Your report is private. Only admins can review it. Reporting does not hide the guild.</Text>
            </View>

            <View style={styles.details}>
              <Text variant="small" muted>What is wrong with this guild?</Text>
              <TextInput
                value={details}
                onChangeText={setDetails}
                multiline
                autoFocus
                maxLength={DetailsMaxLength}
                placeholder={`Its name, description or icon. Up to ${DetailsMaxLength} characters.`}
                placeholderTextColor={theme.inkMuted}
                style={[styles.input, { color: theme.ink, borderColor: theme.rail }]}
                accessibilityLabel="What is wrong with this guild"
              />
            </View>

            {error && <Text variant="small" color={theme.destructive}>{error}</Text>}

            <Button title="Send report" size="lg" disabled={details.trim() === ''} busy={send.isPending} onPress={() => send.mutate()} />
            <Button title="Cancel" variant="ghost" size="lg" onPress={close} />
          </ScrollView>
        )}
      </SheetKeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1 },
  form: { padding: Space.gutterWide - 4, paddingTop: 24, gap: 20 },
  heading: { gap: 8 },
  details: { gap: 6 },
  input: { minHeight: 110, borderWidth: 1, borderRadius: Radius.md, padding: 10, fontFamily: Fonts.sans, fontSize: 15, lineHeight: 20, textAlignVertical: 'top' },
  receivedRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  shrink: { flexShrink: 1 },
});
