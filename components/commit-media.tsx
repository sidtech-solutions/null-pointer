import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Play } from 'lucide-react-native';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Space, useTheme } from '@/constants/theme';
import type { CommitImage, LinkPreview } from '@/lib/types';
import { viewerParams } from '@/lib/viewer';
import { openLink } from '@/lib/links';
import { scrapedTitle, useVideoDetails } from '@/lib/video-details';

export function CommitMedia({ images, preview, compact = false }: { images?: CommitImage[]; preview?: LinkPreview | null; compact?: boolean }) {
  const theme = useTheme();
  const router = useRouter();
  const { width: screen } = useWindowDimensions();
  const width = screen - Space.rail - Space.gutter;
  const shown = (images ?? []).filter((image) => typeof image.url === 'string' && image.url !== '').slice(0, 4);
  const view = (image: CommitImage) => router.push({ pathname: '/image', params: viewerParams(shown.map((candidate) => ({ url: candidate.url, alt: candidate.description })), shown.indexOf(image)) });

  // A page without an image of its own may still be a video with a still, which the card shows under a play mark.
  // A YouTube card names its video and channel, from devnull when it sends them, else from YouTube.
  const video = useVideoDetails(preview);
  const poster = preview?.image_url || preview?.embed?.poster || video?.thumbnail || null;
  const plays = preview?.embed?.kind === 'video' && Boolean(poster);
  const youtube = preview?.embed?.provider?.toLowerCase() === 'youtube';
  const title = preview?.embed?.title || video?.title || (youtube ? scrapedTitle(preview?.title) : preview?.title) || null;
  const author = preview?.embed?.author || video?.author || null;

  if (shown.length === 0 && !preview?.url) {
    return null;
  }

  return (
    <View style={styles.media}>
      {shown.length === 1 && (
        <Pressable onPress={() => view(shown[0])} accessibilityRole="imagebutton" accessibilityLabel={shown[0].description ?? 'Image'}>
          <Image
            source={{ uri: shown[0].url }}
            style={{ width, height: Math.min(320, shown[0].width && shown[0].height ? (width * shown[0].height) / shown[0].width : 200), borderRadius: Radius.lg, backgroundColor: theme.wash }}
            contentFit="cover"
            cachePolicy="disk"
            recyclingKey={shown[0].url}
            transition={0}
            autoplay
          />
        </Pressable>
      )}

      {shown.length > 1 && (
        <View style={styles.grid}>
          {shown.map((image) => (
            <Pressable key={image.id ?? image.url} onPress={() => view(image)} accessibilityRole="imagebutton" accessibilityLabel={image.description ?? 'Image'}>
              <Image
                source={{ uri: image.url }}
                style={{ width: (width - 4) / 2, height: compact ? 120 : 160, borderRadius: Radius.lg, backgroundColor: theme.wash }}
                contentFit="cover"
                cachePolicy="disk"
                recyclingKey={image.url}
                transition={0}
                autoplay
              />
            </Pressable>
          ))}
        </View>
      )}

      {preview?.url && (
        <Pressable onPress={() => openLink(preview.url)} style={[styles.card, { borderColor: theme.hairline }]} accessibilityRole="link" accessibilityLabel={title ?? preview.url}>
          {poster && !compact && (
            <View>
              <Image source={{ uri: poster }} style={{ width: '100%', height: Math.round((width - 2) * 0.5), backgroundColor: theme.wash }} contentFit="cover" cachePolicy="disk" recyclingKey={poster} transition={0} />
              {plays && (
                <View style={styles.playLayer} pointerEvents="none">
                  <View style={styles.play}>
                    <Play size={20} color="#ffffff" fill="#ffffff" strokeWidth={2} />
                  </View>
                </View>
              )}
            </View>
          )}
          <View style={styles.cardBody}>
            <Text variant="mono" muted numberOfLines={1} style={styles.site}>
              {preview.site_name || preview.embed?.provider || hostOf(preview.url)}
              {author ? ` · ${author}` : ''}
            </Text>
            {title ? (
              <Text variant="name" numberOfLines={2} style={styles.title}>{title}</Text>
            ) : null}
            {preview.description && !compact ? (
              <Text variant="small" muted numberOfLines={2}>{preview.description}</Text>
            ) : null}
          </View>
        </Pressable>
      )}
    </View>
  );
}

function hostOf(url: string): string {
  const match = url.match(/^https?:\/\/([^/]+)/i);

  return (match?.[1] ?? url).replace(/^www\./, '');
}

const styles = StyleSheet.create({
  media: { gap: 8, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  card: { borderWidth: 1, borderRadius: Radius.lg, overflow: 'hidden' },
  cardBody: { padding: 10, gap: 2 },
  site: { fontSize: 12, lineHeight: 16 },
  title: { fontSize: 14 },
  playLayer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  play: { width: 48, height: 48, borderRadius: Radius.full, paddingLeft: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0, 0, 0, 0.6)' },
});
