import { useRouter } from 'expo-router';
import { Text as NativeText } from 'react-native';

import { Text, type TextProps } from '@/components/text';
import { Fonts, useTheme } from '@/constants/theme';
import { bioParts } from '@/lib/bio';
import { openInBrowser } from '@/lib/links';

/** A bio or company with each tagged @handle as a tag: its page here when it has one, GitHub otherwise. */
export function BioText({ text, profiles, ...props }: TextProps & { text: string; profiles?: Record<string, unknown> | null }) {
  const theme = useTheme();
  const router = useRouter();

  return (
    <Text {...props}>
      {bioParts(text, profiles).map((part, index) =>
        part.kind === 'text' ? (
          part.text
        ) : (
          <NativeText
            key={index}
            style={{ fontFamily: Fonts.mono, color: theme.primary, backgroundColor: theme.wash }}
            onPress={() => (part.profile ? router.push({ pathname: '/users/[username]', params: { username: part.profile } }) : openInBrowser(`https://github.com/${part.handle}`))}
            accessibilityRole="link"
            accessibilityLabel={part.profile ? `@${part.handle}` : `@${part.handle} on GitHub`}
            suppressHighlighting>
            {` @${part.handle} `}
          </NativeText>
        ),
      )}
    </Text>
  );
}
