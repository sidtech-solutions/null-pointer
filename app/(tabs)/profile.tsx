import { useRouter } from 'expo-router';
import { Settings2, Share2 } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { Header } from '@/components/header';
import { ProfileView, shareProfile } from '@/components/profile-view';
import { useTheme } from '@/constants/theme';
import { useAccount } from '@/lib/account';

export default function ProfileScreen() {
  const theme = useTheme();
  const router = useRouter();
  const account = useAccount();
  const username = account.user?.handle;

  if (!username) {
    return <View style={[styles.screen, { backgroundColor: theme.surface }]} />;
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.surface }]}>
      <Header
        title="Profile"
        right={
          <View style={styles.actions}>
            <Pressable onPress={() => shareProfile(username)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Share profile">
              <Share2 size={20} color={theme.ink} strokeWidth={2} />
            </Pressable>
            <Pressable onPress={() => router.push('/settings')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Settings">
              <Settings2 size={22} color={theme.ink} strokeWidth={2} />
            </Pressable>
          </View>
        }
      />
      <ProfileView username={username} onOpenConnections={(type) => router.push({ pathname: '/users/[username]/[type]', params: { username, type } })} onOpenStarred={() => router.push('/starred')} onOpenScheduled={() => router.push('/scheduled')} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 20 },
});
