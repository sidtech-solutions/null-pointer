import { type InfiniteData, useMutation, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { GuildIcon } from '@/components/guild-icon';
import { Header } from '@/components/header';
import { Text } from '@/components/text';
import { Fonts, Radius, Space, useTheme } from '@/constants/theme';
import { api, ApiError } from '@/lib/client';
import { GuildDescriptionMax, guildFormError, GuildIconMaxBytes, GuildNameMax, hashtagOf } from '@/lib/guilds';
import { notify } from '@/lib/haptics';
import { type Attachment, ImageError, pickIcon, readForUpload } from '@/lib/images';
import { toast } from '@/lib/toast';
import type { GuildBoard } from '@/lib/types';

const Emoji = ['💻', '🚀', '🔥', '🧪', '🎨', '📚', '🛠️', '🎮'];

/**
 * Create a guild, or with `handle` edit one the user moderates, as the web's dialog does: a display name whose
 * letters make the hashtag, what it is about, and an emoji or an uploaded image as its icon.
 */
export default function GuildFormScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { handle } = useLocalSearchParams<{ handle?: string }>();
  const editing = typeof handle === 'string' && handle !== '';
  // An edit starts from the board already on the phone.
  const [existing] = useState(() => (editing ? (queryClient.getQueryData<InfiniteData<GuildBoard>>(['guild', handle])?.pages[0]?.guild ?? null) : null));
  const [name, setName] = useState(existing?.name ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [emoji, setEmoji] = useState(existing?.emoji || Emoji[0]);
  const [icon, setIcon] = useState<Attachment | null>(null);
  const [removeIcon, setRemoveIcon] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hashtag = editing ? handle : hashtagOf(name);
  const keptIcon = existing?.icon_url && !removeIcon ? existing.icon_url : null;
  const invalid = guildFormError(name, description, editing ? handle : null);

  const save = useMutation({
    mutationFn: async () => {
      const upload = icon ? { name: icon.name, type: icon.type, ...(await readForUpload(icon.uri)) } : null;

      return api.saveGuild(editing ? handle : null, { name: name.trim(), description: description.trim(), emoji, removeIcon }, upload);
    },
    onSuccess: ({ guild, message }) => {
      notify('success');
      queryClient.invalidateQueries({ queryKey: ['guilds'] });
      queryClient.invalidateQueries({ queryKey: ['joined-guilds'] });

      if (!guild) {
        // Held for an admin: say so and leave.
        toast(message ?? 'Waiting for review.', 5_000);
        router.back();
      } else if (editing) {
        queryClient.invalidateQueries({ queryKey: ['guild', guild.handle] });
        router.back();
      } else {
        router.replace({ pathname: '/guilds/[handle]', params: { handle: guild.handle } });
      }
    },
    onError: (exception) => {
      notify('error');
      setError(exception instanceof ApiError ? exception.firstError() : 'fatal: could not save the guild.');
    },
  });

  // A typed emoji replaces the one before it, which the field still holds.
  const typeEmoji = (text: string) => {
    const typed = text.trim();
    const next = !Emoji.includes(emoji) && typed.length > emoji.length && typed.startsWith(emoji) ? typed.slice(emoji.length) : typed;

    setEmoji(next || Emoji[0]);
  };

  const upload = async () => {
    try {
      const picked = await pickIcon(GuildIconMaxBytes);

      if (picked) {
        setIcon(picked);
        setError(null);
      }
    } catch (exception) {
      setError(exception instanceof ImageError ? exception.message : 'fatal: could not read that image.');
    }
  };

  const field = [styles.input, { color: theme.ink, borderColor: theme.rail }];

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.screen, { backgroundColor: theme.shell }]}>
      <Header
        title={
          <View style={styles.titleRow}>
            <Pressable onPress={() => router.back()} hitSlop={8} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
              <ChevronLeft size={24} color={theme.ink} strokeWidth={2} />
            </Pressable>
            <Text variant="name" style={styles.title}>{editing ? 'Edit guild' : 'Create a guild'}</Text>
          </View>
        }
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Space.gutterWide }]}>
        <View style={[styles.section, { backgroundColor: theme.surface, borderColor: theme.hairline }]}>
          <View style={styles.mark}>
            {icon ? <Image source={{ uri: icon.uri }} style={styles.picked} contentFit="cover" /> : <GuildIcon guild={{ emoji, icon_url: keptIcon }} size={56} />}
            <View style={styles.shrink}>
              <Text variant="name" numberOfLines={1}>{name.trim() || 'Display name'}</Text>
              <Text variant="mono" muted numberOfLines={1}>{hashtag ? `#${hashtag}` : 'Your hashtag appears here'}</Text>
            </View>
          </View>

          <Text variant="label">Display name</Text>
          <TextInput value={name} onChangeText={setName} maxLength={GuildNameMax} editable={!save.isPending} placeholder="Claude Code" placeholderTextColor={theme.inkMuted} style={field} accessibilityLabel="Display name" />
          <Text variant="small" muted style={styles.hint}>{editing ? 'Spaces and decoration may change; the hashtag stays.' : 'Its letters, numbers and underscores make the hashtag. Matching hashtags in commits link to the guild.'}</Text>

          <Text variant="label">About</Text>
          <TextInput value={description} onChangeText={setDescription} maxLength={GuildDescriptionMax} multiline editable={!save.isPending} placeholder="What is this guild for?" placeholderTextColor={theme.inkMuted} style={[field, styles.about]} accessibilityLabel="About" />

          <Text variant="label">Icon</Text>
          <View style={styles.choices} accessibilityRole="radiogroup">
            {Emoji.map((choice) => (
              <Pressable key={choice} onPress={() => setEmoji(choice)} style={[styles.choice, { borderColor: choice === emoji ? theme.primary : theme.rail }]} accessibilityRole="radio" accessibilityState={{ checked: choice === emoji }} accessibilityLabel={choice}>
                <Text style={styles.choiceText}>{choice}</Text>
              </Pressable>
            ))}
            {/* Any other emoji, from the keyboard; the server refuses one it does not know. */}
            <TextInput value={Emoji.includes(emoji) ? '' : emoji} onChangeText={typeEmoji} placeholder="…" placeholderTextColor={theme.inkMuted} style={[styles.choice, styles.other, { color: theme.ink, borderColor: Emoji.includes(emoji) ? theme.rail : theme.primary }]} accessibilityLabel="Another emoji" />
          </View>
          <View style={styles.row}>
            <Button title={icon || keptIcon ? 'Change image' : 'Upload image'} variant="outline" size="sm" onPress={upload} disabled={save.isPending} />
            {(icon || keptIcon) && (
              <Button
                title="Remove image"
                variant="outline"
                size="sm"
                disabled={save.isPending}
                onPress={() => {
                  setIcon(null);
                  setRemoveIcon(true);
                }}
              />
            )}
          </View>
          <Text variant="small" muted style={styles.hint}>JPEG, PNG or WebP, up to 2 MB. An image takes the emoji&apos;s place.</Text>

          {(error ?? (name !== '' || description !== '' ? invalid : null)) && <Text variant="small" color={theme.destructive}>{error ?? invalid}</Text>}

          <Button title={editing ? 'Save changes' : 'Create guild'} size="lg" disabled={invalid !== null} busy={save.isPending} onPress={() => { setError(null); save.mutate(); }} />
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
  section: { padding: Space.gutter, gap: 10, borderRadius: Radius.lg, borderWidth: StyleSheet.hairlineWidth },
  mark: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  picked: { width: 56, height: 56, borderRadius: Radius.lg },
  input: { minHeight: 44, borderWidth: 1, borderRadius: Radius.md, paddingHorizontal: 10, paddingVertical: 8, fontFamily: Fonts.sans, fontSize: 15, lineHeight: 20 },
  about: { minHeight: 96, textAlignVertical: 'top' },
  hint: { fontSize: 12, lineHeight: 16 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { width: 44, height: 44, borderWidth: 1, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  choiceText: { fontSize: 22, lineHeight: 28 },
  other: { fontSize: 20, textAlign: 'center', padding: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  shrink: { flexShrink: 1, flex: 1 },
});
