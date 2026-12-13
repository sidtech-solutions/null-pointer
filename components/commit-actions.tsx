import { ChevronDown, ChevronRight, Ellipsis, MessageSquareReply, Quote, Star } from 'lucide-react-native';
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Alert, Platform, Pressable, Share, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, useTheme } from '@/constants/theme';
import { baseUrl } from '@/lib/client';
import { compact as compactCount, count } from '@/lib/display';
import { showOptions } from '@/lib/options';
import { isOrganization, isOwnCommit } from '@/lib/profiles';
import type { Commit, User } from '@/lib/types';

export type CommitHandlers = {
  onStar?: (commit: Commit) => void;
  onReply?: (commit: Commit) => void;
  onQuote?: (commit: Commit) => void;
  onOpen?: (commit: Commit) => void;
  onDelete?: (commit: Commit) => void;
  onPin?: (commit: Commit) => void;
  /** Opens the commit as an image to share. */
  onCard?: (commit: Commit) => void;
  onOpenAuthor?: (user: User) => void;
  /** Feed only: toggles the reply thread in place. */
  onToggleReplies?: (commit: Commit) => void;
  onReport?: (commit: Commit) => void;
  /** Asks the server for the commit in the reader's language and shows it in place. */
  onTranslate?: (commit: Commit) => void;
  onShowOriginal?: (commit: Commit) => void;
  /** An @mention of a GitHub organization opens its page, not a profile. */
  onOpenOrg?: (handle: string) => void;
  onPastel?: (commit: Commit) => void;
  /** A guild's label opens its board. */
  onOpenGuild?: (handle: string) => void;
  /** A hashtag that names no guild searches commits for it. */
  onOpenHashtag?: (tag: string) => void;
  /** The guild whose board is showing: its own label is left off the rows there. */
  boardGuild?: string | null;
  /** On a board the user moderates: features the commit there, or takes the feature away. */
  onBoardPin?: (commit: Commit) => void;
  /** The commit pinned to the board being shown, so its menu offers to unpin it. */
  boardPinnedId?: string | null;
  /** Lists who starred one of the user's own commits. */
  onStargazers?: (commit: Commit) => void;
  onVote?: (commit: Commit, optionId: string) => void;
  /** Pastéis left today, or null when the mode is off. */
  pasteisLeft?: number | null;
  /** Ids of the organizations the user is a member of: a commit from one of them is theirs too. */
  organizationIds?: readonly string[];
};

/** Every control in the row is at least 44pt tall and 48pt wide: a thumb target, not a pointer target. */
export const ActionHeight = 44;

// Each action is a sibling of the row's own press area, never nested in it, so
// a tap near the icon can only hit the action or nothing: it never opens the commit.
export function Action({ onPress, disabled = false, label, centered = false, children }: { onPress?: () => void; disabled?: boolean; label: string; centered?: boolean; children: ReactNode }) {
  const theme = useTheme();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      android_ripple={{ color: theme.wash, borderless: true, radius: 24 }}
      hitSlop={{ top: 2, bottom: 2 }}
      style={({ pressed }) => [styles.action, centered && styles.centered, pressed && styles.pressed]}>
      {children}
    </Pressable>
  );
}

export function CommitActions({
  commit,
  viewerId,
  compact = false,
  withQuote = true,
  withReplies = true,
  hasThread = false,
  repliesOpen = false,
  expandable = true,
  handlers,
}: {
  commit: Commit;
  viewerId: string | number | undefined;
  compact?: boolean;
  withQuote?: boolean;
  withReplies?: boolean;
  hasThread?: boolean;
  repliesOpen?: boolean;
  /** Whether the replies count opens the thread in place instead of the commit page. */
  expandable?: boolean;
  handlers: CommitHandlers;
}) {
  const theme = useTheme();
  const isOwn = isOwnCommit(commit, viewerId, handlers.organizationIds);
  // Only a person's own commit goes on their profile; one they posted as an organization is the organization's.
  const isPersonal = viewerId !== undefined && String(commit.author?.id) === String(viewerId);
  const isApproved = commit.status === 'approved' || commit.status === '';
  const pasteis = handlers.pasteisLeft ?? null;
  // Pastéis go to people: the server has none to give an organization's commit.
  const canGivePastel = pasteis !== null && !isOwn && !isOrganization(commit.author) && isApproved && viewerId !== undefined;
  const pastelCount = commit.pasteis_count ?? 0;
  // A person's own pending commit keeps its star and quote; an organization's does not gain them through its members.
  const canReact = isApproved || isPersonal;
  const showsReplies = repliesOpen || (withReplies && !hasThread && commit.replies_count > 0);
  const toggleReplies = () => ((expandable && handlers.onToggleReplies) || handlers.onOpen)?.(commit);
  const iconSize = compact ? 16 : 18;
  const labelStyle = compact ? styles.compactLabel : undefined;

  const more = () => {
    const url = commit.html_url ?? `${baseUrl()}/@${commit.author.handle}/commits/${commit.id}`;
    const share = () => Share.share(Platform.OS === 'ios' ? { url } : { message: url });
    const remove = () =>
      Alert.alert('Delete this commit?', "There's no undo.", [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => handlers.onDelete?.(commit) },
      ]);

    const report = () => handlers.onReport?.(commit);
    const canReport = !isOwn && isApproved && Boolean(handlers.onReport);
    // Only the user's own top-level commits can be pinned, as on the web's More menu.
    const pinLabel = commit.is_pinned ? 'Unpin from profile' : 'Pin to profile';
    const canPin = isPersonal && !commit.parent_id && Boolean(handlers.onPin);
    const togglePin = () => handlers.onPin?.(commit);
    const canCard = isApproved && Boolean(handlers.onCard);
    const card = () => handlers.onCard?.(commit);
    // Translating needs a body; a commit already showing its translation offers the original instead.
    const canTranslate = isApproved && commit.body.trim() !== '' && Boolean(handlers.onTranslate) && !(commit.translated && commit.translation?.translated);
    const translate = () => handlers.onTranslate?.(commit);
    // Only the author is told who starred a commit, as on the web.
    const canSeeStargazers = isPersonal && commit.stars_count > 0 && Boolean(handlers.onStargazers);
    const stargazers = () => handlers.onStargazers?.(commit);
    // A guild's moderator features one top-level commit of its board.
    const canBoardPin = Boolean(handlers.onBoardPin) && (!commit.parent_id || commit.id === handlers.boardPinnedId);
    const boardPin = () => handlers.onBoardPin?.(commit);

    // The system sheet on iOS, the app's own on Android; one list of choices feeds both.
    showOptions(commit.short_hash || '', [
      { label: 'Share link', run: share },
      ...(canCard ? [{ label: 'Share as image', run: card }] : []),
      ...(canTranslate ? [{ label: 'Translate', run: translate }] : []),
      ...(canSeeStargazers ? [{ label: 'Who starred this', run: stargazers }] : []),
      ...(canPin ? [{ label: pinLabel, run: togglePin }] : []),
      ...(canBoardPin ? [{ label: commit.id === handlers.boardPinnedId ? 'Unpin from board' : 'Pin to board', run: boardPin }] : []),
      ...(canReport ? [{ label: 'Report commit', run: report }] : []),
      ...(isOwn ? [{ label: 'Delete', run: remove, destructive: true }] : []),
    ]);
  };

  return (
    <View style={styles.row}>
      {canReact && (
        <Action onPress={() => handlers.onStar?.(commit)} label={commit.starred ? 'Unstar commit' : 'Star commit'}>
          <Star size={iconSize} color={commit.starred ? theme.primary : theme.inkMuted} fill={commit.starred ? theme.primary : 'transparent'} strokeWidth={2} />
          {commit.stars_count > 0 && (
            <Text variant="mono" color={commit.starred ? theme.primary : theme.inkMuted} style={labelStyle}>{compactCount(commit.stars_count)}</Text>
          )}
        </Action>
      )}

      {pasteis !== null && (
        <Action onPress={canGivePastel ? () => handlers.onPastel?.(commit) : undefined} label={canGivePastel ? `Give a pastel, ${pastelCount} given, ${pasteis} left today` : `${pastelCount} pastéis`}>
          <Image source={require('../assets/images/pastel-de-nata.png')} style={{ width: compact ? 18 : 20, height: compact ? 18 : 20 }} contentFit="contain" />
          <Text variant="mono" muted style={labelStyle}>{compactCount(pastelCount)}</Text>
        </Action>
      )}

      {withQuote && canReact && (
        <Action onPress={() => handlers.onQuote?.(commit)} label="Quote" centered>
          <Quote size={iconSize} color={theme.inkMuted} strokeWidth={2} />
        </Action>
      )}

      <Action onPress={() => handlers.onReply?.(commit)} label="Reply" centered={showsReplies}>
        <MessageSquareReply size={iconSize} color={theme.inkMuted} strokeWidth={2} />
        {!showsReplies && <Text variant="small" muted style={[styles.label, labelStyle]}>Reply</Text>}
      </Action>

      {showsReplies && (
        <Action onPress={toggleReplies} label={repliesOpen ? 'Hide replies' : count(commit.replies_count, 'reply', 'replies')}>
          {repliesOpen ? <ChevronDown size={16} color={theme.primary} strokeWidth={2} /> : <ChevronRight size={16} color={theme.primary} strokeWidth={2} />}
          <Text variant="small" color={theme.primary} style={[styles.label, labelStyle]}>{repliesOpen ? 'Hide replies' : count(commit.replies_count, 'reply', 'replies')}</Text>
        </Action>
      )}

      <View style={styles.spacer} />

      <Action onPress={more} label="More" centered>
        <Ellipsis size={iconSize} color={theme.inkMuted} strokeWidth={2} />
      </Action>
    </View>
  );
}

const styles = StyleSheet.create({
  // Pulled left so the first icon lines up with the text above, and up into
  // the gap so the row reads as tight as before while the targets stay 44pt.
  row: { flexDirection: 'row', alignItems: 'center', marginLeft: -12, marginTop: -8, marginBottom: -6, gap: 4 },
  action: { flexDirection: 'row', alignItems: 'center', minWidth: 48, height: ActionHeight, paddingHorizontal: 12, gap: 6, borderRadius: Radius.full },
  centered: { justifyContent: 'center' },
  pressed: { opacity: 0.45 },
  label: { fontSize: 13, lineHeight: 18, fontVariant: ['tabular-nums'] },
  compactLabel: { fontSize: 12, lineHeight: 16, fontVariant: ['tabular-nums'] },
  spacer: { flex: 1 },
});
