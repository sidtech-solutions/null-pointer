export type Lane = number | string | null;

/** The stream a user is on right now, as the server found it on their profile; gone once it ends. */
export type LiveStream = { platform: 'youtube' | 'twitch' | string; url: string; thumbnail_url: string; ends_at: string };

/** Who a profile belongs to: a person, or a GitHub organization its members post as. */
export type ProfileType = 'user' | 'organization';

export type User = {
  /** Set where the server answers a profile rather than a plain user: a commit's author, a notification's actor. An organization there has no `live`, counts or `created_at`. */
  type?: ProfileType;
  id: string | number;
  handle: string;
  name: string | null;
  avatar_url: string | null;
  bio?: string | null;
  lane: Lane;
  company?: string | null;
  location?: string | null;
  website?: string | null;
  github_url?: string | null;
  html_url?: string | null;
  created_at?: string | null;
  live?: LiveStream | null;
  followers_count?: number;
  following_count?: number;
  commits_count?: number;
};

/** Someone the server suggests following: a user with why, and whether they already follow the reader. */
export type SuggestedUser = User & { is_followed?: boolean; follows_you?: boolean; followed_by_following_count?: number };

/**
 * An organization on GitHub, as `organizations/{handle}` describes it: commits mention it, people follow it and its
 * members post as it. `lane` is the color its admins chose, null for the default. Its own page also says how many
 * follow it, who its admins are, whether the reader follows it and may claim it.
 */
export type Organization = {
  id?: string;
  handle: string;
  name: string | null;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
  website: string | null;
  github_url: string;
  html_url: string;
  lane?: Lane;
  is_followed?: boolean;
  followers_count?: number;
  admins?: User[];
};

/** An organization the user belongs to, which they may post as: with its id, as a commit's author carries it, and their role in it. */
export type MemberOrganization = Organization & { id: string; role: 'admin' | 'member' | string | null };

/** An organization as its own page gets it: with whether the reader follows it, may claim it, and where its members manage it on the web. */
export type OrganizationPage = Organization & { is_following: boolean; can_claim: boolean; settings_url: string | null };

/** A key approved to sign as the user, as the web's Devices page lists them. */
export type Device = { id: string; name: string; /** The app that asked for the key, when it said its name. */ app_name?: string | null; fingerprint: string; approved_at: string; last_used_at: string | null };

/** The user's own timeouts and bans, newest first, as their profile on the web shows them. Reasons and durations come as words. */
export type ModerationHistory = {
  timeouts_count: number;
  bans_count: number;
  timeouts: { id: string; reason: string; duration: string; started_at: string; ends_at: string }[];
  bans: { id: string; reason: string; banned_at: string }[];
};

export type TranslationLanguage = { code: string; name: string; native_name: string };

/** What the web's settings show only the user: time zone, translation, and whether they are an admin. */
export type UserSettings = { timezone: string | null; show_local_time: boolean; translation_language: string | null; automatic_translation: boolean; translation_languages: TranslationLanguage[]; is_admin: boolean };

/** A commit in another language, as `POST commits/{id}/translation` answers: null segments while the translation is still being made. */
export type CommitTranslation = { language: string; source_language: string | null; source_name: string | null; available: boolean; translated: { body_segments?: BodySegment[] | null; preview_segments?: BodySegment[] | null } | null };

/** A /dev/null GitHub issue the composer can reference by number. */
export type IssueSuggestion = { number: number; title: string; url: string };

export type ScheduledStatus = 'scheduled' | 'pending' | 'approved' | 'rejected' | 'deleted';

/** A commit waiting in the user's queue, or one already submitted and what became of it. */
export type ScheduledCommit = { id: string; /** The organization it goes out as, or null when it goes out as the user. */ author?: User | null; body: string | null; body_segments?: BodySegment[] | null; preview_segments?: BodySegment[] | null; poll_options: string[] | null; image_count: number; scheduled_at: string; submitted_at: string | null; status: ScheduledStatus };

/** A guild as a commit names it: enough for a label that opens its board. `icon_url` is signed for the reader. */
export type GuildBadge = { handle: string; name: string; emoji: string | null; icon_url?: string | null };

/**
 * A guild: a public group around a hashtag, with a bulletin board. Joining brings its commits to Following; muting
 * hides them everywhere. A guild without a moderator is paused and takes no new board posts.
 */
export type Guild = GuildBadge & { description: string | null; member_count: number; is_joined: boolean; is_muted: boolean; is_paused: boolean; html_url?: string | null };

/** A guild the user joined, with the commits they missed there since `read_from`: their last visit to its board, or the join. */
export type JoinedGuild = GuildBadge & { missed_commits: number; read_from: string | null; html_url?: string | null };

/** A page of a guild's board: 30 commits, newest first, beside the guild itself, the moderator's pin and whether the reader moderates it. */
export type GuildBoard = { guild: Guild; pinned_commit: Commit | null; can_moderate: boolean; data: Commit[]; next: number | null };

/** A hot topic: what many people are committing about, with a short recap while it is fresh and safe to show. */
export type Headline = { id: string; name: string; summary: string | null };

/** A hot topic's page: its headline, its recap, and the week's commits about it, newest first. */
export type HeadlinePage = { name: string; summary: string | null; commits: Commit[] };

export type ReplyPreview = {
  data: Commit[];
  next_cursor?: string | null;
};

export type CommitImage = { id?: string; url: string; width?: number; height?: number; description?: string | null };

/** A link the web plays in place, like a YouTube video: who serves it, what kind it is, and a still to show before it plays. */
export type LinkEmbed = { provider: string; kind: 'video' | 'audio' | string; src: string; aspect_ratio?: string | null; height?: number | null; poster?: string | null; title?: string | null; author?: string | null };

export type LinkPreview = { url: string; title?: string | null; description?: string | null; image_url?: string | null; site_name?: string | null; /** The server has not fetched the page yet; ask again for the card. */ is_pending?: boolean; embed?: LinkEmbed | null };

/** A commit as the web's public commit search answers it: the model with its author under `user`, not a CommitResource. */
export type CommitHit = { id: string; body: string; created_at: string | null; replies_count?: number; stars_count?: number; user?: Pick<User, 'id' | 'handle' | 'name' | 'avatar_url' | 'lane'> | null };

/** A draft as the server would keep it, from `POST commits/preview`. */
export type CommitPreview = { body: string; body_segments?: BodySegment[] | null; preview_segments?: BodySegment[] | null; mentions?: Mention[] };

export type BodySegment = { type: 'text'; text: string } | { type: 'code'; code: string } | { type: 'block'; language?: string | null; /** The code highlighted by the server, as tempest/highlight HTML. */ html?: string; code?: string };

/** `id` is the profile the mention captured, which outlives a rename; null when the handle was nobody's. */
export type Mention = { handle: string; offset?: number; length?: number; kind?: 'user' | 'organization'; id?: string | null };

export type PollOption = { id: string; label: string; votes_count?: number | null; voted?: boolean; percentage?: number | null };

export type Poll = { id: string; options: PollOption[]; closes_at?: string | null; is_closed?: boolean; has_voted?: boolean; votes_count?: number | null };

export type Commit = {
  id: string;
  body: string;
  status: string;
  author: User;
  created_at: string | null;
  parent_id: string | null;
  replies_count: number;
  stars_count: number;
  starred: boolean;
  short_hash?: string;
  html_url?: string | null;
  deleted_at?: string | null;
  parent?: Commit | null;
  quoted_commit_id?: string | null;
  quoted_commit?: Commit | null;
  reply_preview?: ReplyPreview | null;
  images?: CommitImage[];
  link_preview?: LinkPreview | null;
  is_pinned?: boolean;
  body_segments?: BodySegment[] | null;
  preview_segments?: BodySegment[] | null;
  mentions?: Mention[];
  series_id?: string | null;
  series_position?: number | null;
  series_size?: number | null;
  poll?: Poll | null;
  pasteis_count?: number;
  /** The guild whose board the commit was posted to, or null for an ordinary commit. Absent when the server did not load it. */
  guild?: GuildBadge | null;
  guild_handle?: string | null;
  /** The guilds the body's hashtags name, by handle. The server sends an empty list when there are none. */
  guild_mentions?: Record<string, GuildBadge> | GuildBadge[] | null;
  /** On Following: the handle of the joined guild that alone brought the commit there. */
  joined_guild?: string | null;
  /** App only: the translation fetched for this commit, and whether it is the one showing. */
  translation?: CommitTranslation | null;
  translated?: boolean;
};

export type Page<T> = {
  data: T[];
  meta?: { next_cursor?: string | null };
  next_cursor?: string | null;
};

export type CommitThread = {
  commit: Commit;
  /** Oldest first. */
  ancestors: Commit[];
  series: Commit[];
};

export type Streaks = { longest: number; current: number };

export type Badge = { id: string; name: string; description?: string; icon?: string; unlocked?: boolean; progress?: number; target?: number };

export type Rank = { rank: string; level: number; min_xp: number; description?: string; achieved?: boolean };

export type Achievements = { level: number; rank: string; xp?: number; next_level_xp?: number | null; level_progress?: number; ranks?: Rank[]; badges?: Badge[] };

export type ActivityScale = 'day' | 'week' | 'month' | 'year';

export type Activity = { scale: ActivityScale; buckets: { date: string; count: number }[] };

export type Profile = {
  user: User;
  commits_count: number;
  followers_count: number;
  following_count: number;
  is_following: boolean;
  follows_you: boolean;
  is_muting: boolean;
  pinned_commit: Commit | null;
  streaks: Streaks;
  achievements: Achievements | null;
  activity: Activity | null;
  /** Handles the bio or company tags that have a page on dev/null, by lowercase handle. */
  bio_profiles?: Record<string, string> | null;
};

export type Connection = { user: User; is_followed: boolean; follows_you: boolean };

export type NotificationType = 'replied' | 'mentioned' | 'starred' | 'quoted' | 'followed' | 'approved' | 'rejected' | 'first_commit' | 'leveled_up' | 'timed_out' | string;

/** A timeout a moderator gave the user: why, for how long in words, and when posting resumes. */
export type NotificationTimeout = { reason: string; duration: string; ends_at: string };

export type Notification = {
  id: string;
  type: NotificationType;
  /** A person, or an organization that replied, quoted or mentioned; `type` says which. */
  actor: User & { is_followed?: boolean };
  actors?: User[];
  /** The organization the user hears about it for, as one of its members; null or absent when it is their own. */
  organization?: Organization | null;
  /** On `timed_out` only. */
  timeout?: NotificationTimeout | null;
  /** On `leveled_up`, when the server says which level and rank. */
  level?: number | null;
  rank?: string | null;
  rank_description?: string | null;
  actors_count?: number;
  created_at: string | null;
  read_at?: string | null;
  unread_count?: number;
  commit?: (Partial<Commit> & { id: string }) | null;
  commit_id?: string | null;
  reason?: string | null;
  group_id?: string;
  event_count?: number;
};

export type CurrentUser = {
  user: User;
  unread_notifications_count: number;
  preferred_lane: Lane;
  automatic_lane: number | null;
  pasteis_mode: boolean;
  github_synced_at: string | null;
  /** The terms and privacy policy in force, as the moment they took effect; null if the server predates them. */
  terms_version: string | null;
  terms_accepted_at: string | null;
  /** False once a newer version is in force than the one accepted, or nothing was accepted yet. */
  terms_accepted: boolean;
  apple_linked: boolean;
  pasteis_remaining: number | null;
  pasteis_resets_at: string | null;
  /** null while Remotes are turned off. */
  remotes: RemotesSettings | null;
  /** The organizations the user is a member of, oldest membership first: who they may post as. Absent on an answer cached by an older build. */
  organizations?: MemberOrganization[];
};

export type RemotesFrom = 'following' | 'everyone';

/** Who can push to the user, whether they share pulls, what the site lets them choose, and the unread badge. */
export type RemotesSettings = { from: RemotesFrom; pull_receipts: boolean; requests: boolean; everyone: boolean; unread_count: number };

export const PollDurations = [
  { minutes: 60, label: '1 hour' },
  { minutes: 1440, label: '1 day' },
  { minutes: 4320, label: '3 days' },
  { minutes: 10080, label: '7 days' },
] as const;

export type PollDuration = (typeof PollDurations)[number]['minutes'];

/** A poll being composed: 2 to 4 options of up to 50 characters, and how long it runs. */
export type NewPoll = { options: string[]; duration: PollDuration };

export const PollLimits = { minOptions: 2, maxOptions: 4, maxOptionLength: 50 } as const;

export const MessageMaxLength = 2000;

export const OrgLimits = { maxNameLength: 60, maxMembers: 100 } as const;

export type InboxTab = 'open' | 'fetched' | 'stashed';

export type PushAccess = 'open' | 'request' | 'waiting' | 'restricted' | 'closed';

export type OrgRole = 'maintainer' | 'contributor';

export type OrgEvent = 'created' | 'added' | 'removed' | 'left' | 'renamed' | 'promoted' | 'demoted' | 'inherited' | 'ping' | 'call_started' | 'call_answered' | 'call_cancelled' | 'call_declined' | 'call_missed' | 'call_failed';

/** How long a conversation stays quiet; `off` ends a mute. */
export type MuteDuration = 'hour' | 'tomorrow' | 'week' | 'forever' | 'off';

export type MessageReaction = { user_id: string; emoji: string };

export type ReactionUsage = { emoji: string; count: number };

export type MessageReply = { id: number; user_id: string; body: string; images_count: number; has_voice?: boolean };

export type MessageImage = { id: string; url: string; width: number; height: number; description: string | null };

export type MessageVoice = { id: string; duration_ms: number; waveform: number[]; url: string };

export type Message = {
  id: number;
  pinned_at?: string | null;
  user_id: string;
  client_id: string;
  body: string;
  body_segments?: BodySegment[] | null;
  reply_to_id?: number | null;
  reply_to?: MessageReply | null;
  link_preview?: LinkPreview | null;
  images?: MessageImage[];
  voice?: MessageVoice | null;
  reactions?: MessageReaction[];
  /** Orgs only: a logged change rather than something someone wrote. */
  event?: OrgEvent | null;
  subject_id?: string | null;
  user?: User;
  subject?: User | null;
  created_at: string;
};

export type OrgRef = { id: string; name: string | null };

export type OrgMember = { user: User; role: OrgRole | null; read_through_id?: number };

export type ConversationSummary = {
  id: string;
  kind: 'direct' | 'org';
  name: string | null;
  partner: User | null;
  members: { user: User; role: OrgRole | null }[] | null;
  last_message: Message | null;
  last_message_at: string | null;
  /** Messages from others the user hasn't pulled yet. */
  ahead: number;
  partner_read_through_id: number;
  partner_read_at: string | null;
  is_archived: boolean;
  pinned_at?: string | null;
  muted_until_at?: string | null;
};

export type InboxPage = { data: ConversationSummary[]; has_more: boolean; unread_count: number; requests_count: number };

export type ReactionChange = { id: number; reactions: MessageReaction[] };

type ThreadBase = { messages: Message[]; has_older: boolean; reactions_version: number; reaction_changes: ReactionChange[]; read_through_id: number; is_archived: boolean; pinned_at: string | null; muted_until_at: string | null; access: PushAccess };

export type DirectThread = ThreadBase & { kind: 'direct'; partner: User; partner_read_through_id: number; partner_read_at: string | null; partner_typing: boolean };

/** `pinned` is the org's pinned messages, newest pin first; null in a poll that found them unchanged. */
export type OrgThread = ThreadBase & { kind: 'org'; org: OrgRef; members: OrgMember[]; typing: string[]; role: OrgRole | null; pinned: Message[] | null };

export type Thread = DirectThread | OrgThread;

export type Candidate = { user: User; reason: string | null };

/** A relay the phones send the call through, with credentials good for one call. */
export type IceServer = { urls: string[]; username: string; credential: string };

/** The call ringing for the user: who, their offer, and whether that remote is muted. */
export type IncomingCall = { partner: User; sdp: string; is_muted: boolean };
