import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Header } from '@/components/header';
import { ProfileView } from '@/components/profile-view';
import { Text } from '@/components/text';
import { useTheme } from '@/constants/theme';
import { api, ApiError } from '@/lib/client';
import { retryUnlessMissing } from '@/lib/query-client';

export default function UserScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { username } = useLocalSearchParams<{ username: string }>();

  // Organizations share the "@handle" space with people. A link or a mention only carries the handle, so when no user
  // has it, the organization's page is asked for, and takes this screen's place if there is one. The profile below
  // stays mounted throughout: mounting it again would ask for the missing user again, and the lookup after it, forever.
  const profile = useQuery({ queryKey: ['profile', username], queryFn: () => api.profile(username), retry: retryUnlessMissing });
  const missing = profile.error instanceof ApiError && profile.error.status === 404;
  const organization = useQuery({ queryKey: ['organization', username], queryFn: () => api.organization(username), enabled: missing, retry: false, staleTime: 5 * 60_000 });
  const isOrganization = missing && typeof organization.data?.handle === 'string';

  useEffect(() => {
    if (isOrganization) {
      router.replace({ pathname: '/orgs/[handle]', params: { handle: username } });
    }
  }, [isOrganization, router, username]);

  return (
    <View style={[styles.screen, { backgroundColor: theme.surface }]}>
      <Header
        title={
          <View style={styles.titleRow}>
            <Pressable onPress={() => router.back()} hitSlop={8} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
              <ChevronLeft size={24} color={theme.ink} strokeWidth={2} />
            </Pressable>
            <Text variant="mono" style={styles.title}>@{username}</Text>
          </View>
        }
      />
      {/* While the organization is being looked up, or is about to take over, the "no such user" error stays out of sight. */}
      <ProfileView username={username} bottomInset={insets.bottom} quietErrors={missing && (organization.isFetching || isOrganization)} onOpenConnections={(type) => router.push({ pathname: '/users/[username]/[type]', params: { username, type } })} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: -8 },
  back: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15 },
});
