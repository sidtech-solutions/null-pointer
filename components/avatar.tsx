import { Image } from 'expo-image';
import { useState } from 'react';
import { PixelRatio, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, useTheme } from '@/constants/theme';
import { sizedAvatarUrl } from '@/lib/avatar-url';
import { isOrganization } from '@/lib/profiles';
import type { User } from '@/lib/types';

export function Avatar({ user, size = 40, lane, dashed = false, square }: { user: Pick<User, 'name' | 'handle' | 'avatar_url'> & { type?: string | null }; size?: number; lane?: string; dashed?: boolean; square?: boolean }) {
  const theme = useTheme();
  // Organizations are rounded squares, as on the web.
  const boxed = square ?? isOrganization(user);
  const radius = boxed ? Math.max(Radius.sm, Math.round(size * 0.18)) : Radius.full;
  const edge = boxed ? { borderWidth: StyleSheet.hairlineWidth, borderColor: theme.hairline } : null;
  const initial = (user.name || user.handle || '?').trim().charAt(0).toUpperCase();

  // Fetched at the drawn size, in device pixels, as the web does: a 40pt avatar needs no 460px JPEG.
  const uri = user.avatar_url ? sizedAvatarUrl(user.avatar_url, size * PixelRatio.get()) : null;
  // GitHub's avatar CDN can stall for seconds on a slow network; a load that gives up shows the initial instead of a hole.
  // Keyed to the URL: a recycled row showing someone else starts fresh.
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const failed = failedUri !== null && failedUri === uri;
  const image = uri && !failed ? (
    <Image source={{ uri }} style={[{ width: size, height: size, borderRadius: radius, backgroundColor: theme.wash }, edge]} cachePolicy="disk" transition={0} recyclingKey={uri} onError={() => setFailedUri(uri)} />
  ) : (
    <View style={[{ width: size, height: size, borderRadius: radius, backgroundColor: theme.wash, alignItems: 'center', justifyContent: 'center' }, edge]}>
      <Text variant="name" muted>{initial}</Text>
    </View>
  );

  if (!lane) {
    return image;
  }

  return (
    <View style={{ padding: 2, borderWidth: 2, borderColor: lane, borderStyle: dashed ? 'dashed' : 'solid', borderRadius: boxed ? radius + 4 : Radius.full, backgroundColor: theme.surface }}>
      {image}
    </View>
  );
}
