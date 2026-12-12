import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

// How notifications look when the app is open
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function registerForPush(): Promise<{ token: string | null; status: string }> {
  // Push does not work in the browser
  if (Platform.OS === 'web') {
    return { token: null, status: 'Push notifications are not available on web.' };
  }

  // Push needs a real phone, not an emulator
  if (!Device.isDevice) {
    return { token: null, status: 'Use a real device for push notifications.' };
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  let finalStatus = existing.status;
  if (finalStatus !== 'granted') {
    const requested = await Notifications.requestPermissionsAsync();
    finalStatus = requested.status;
  }
  if (finalStatus !== 'granted') {
    return { token: null, status: 'Notification permission denied.' };
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) {
    return { token: null, status: 'Missing EAS project id (we will add it before the build).' };
  }

  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  return { token: data, status: 'Notifications enabled.' };
}

export function usePushNotifications() {
  const { user } = useAuth();
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    (async () => {
      try {
        const result = await registerForPush();
        if (cancelled) return;
        setStatus(result.status);
        setToken(result.token);

        if (result.token) {
          // Save the token for this user (ignored if it already exists)
          const { error } = await supabase
            .from('push_tokens')
            .upsert({ token: result.token }, { onConflict: 'user_id,token' });
          if (error && !cancelled) setStatus(error.message);
        }
      } catch (e: any) {
        if (!cancelled) setStatus(e.message ?? 'Could not set up notifications.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user]);

  return { token, status };
}