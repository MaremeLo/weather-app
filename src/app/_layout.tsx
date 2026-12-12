import { AuthProvider, useAuth } from '@/context/AuthContext';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';

function RootNavigator() {
  const { session, loading } = useAuth();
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

  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}