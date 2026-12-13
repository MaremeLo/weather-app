import { AuthProvider, useAuth } from '@/context/AuthContext';
import { SettingsProvider, useSettings } from '@/context/SettingsContext';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

function RootNavigator() {
  const { session, loading } = useAuth();
  const { colors, isDark } = useSettings();
  const segments = useSegments();
  const router = useRouter();

  // Registers this device for push notifications once the user is logged in
  usePushNotifications();

  useEffect(() => {
    if (loading) return;
    const onLoginScreen = (segments[0] as string) === 'login';

    if (!session && !onLoginScreen) {
      router.replace('/login' as any);
    } else if (session && onLoginScreen) {
      router.replace('/');
    }
  }, [session, loading, segments]);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </>
  );
}

export default function RootLayout() {
  return (
    <SettingsProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </SettingsProvider>
  );
}