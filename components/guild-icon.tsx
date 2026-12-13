import { Image } from 'expo-image';
import { View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, useTheme } from '@/constants/theme';

/** A guild's mark: its uploaded icon when it has one, else its emoji on the wash. */
export function GuildIcon({ guild, size = 40 }: { guild: { emoji?: string | null; icon_url?: string | null }; size?: number }) {
  const theme = useTheme();
  const radius = size >= 64 ? Radius.xl : Radius.lg;

  return (
    <View style={{ width: size, height: size, borderRadius: radius, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: theme.wash, alignItems: 'center', justifyContent: 'center' }}>
      {guild.icon_url ? (
        <Image source={{ uri: guild.icon_url }} style={{ width: size, height: size }} contentFit="cover" cachePolicy="disk" recyclingKey={guild.icon_url} transition={0} />
      ) : (
        <Text style={{ fontSize: Math.round(size * 0.5), lineHeight: Math.round(size * 0.65) }}>{guild.emoji || '#'}</Text>
      )}
    </View>
  );
}
