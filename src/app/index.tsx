import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { Favorite, useFavorites } from '@/hooks/useFavorites';
import { useLocation } from '@/hooks/useLocation';
import { describeWeather, useWeather } from '@/hooks/useWeather';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

// Used only while the location is still loading
const FALLBACK = { latitude: 14.6937, longitude: -17.4441 };

export default function HomeScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { colors, formatTemp, formatWind } = useSettings();
  const { coords, city, loading: locLoading, usingDefault, error: locError } = useLocation();
  const { favorites, removeFavorite, refresh: refreshFavorites } = useFavorites();

  // Name from sign up, or the part of the email before the @
  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    '';

  // null = show my GPS location, otherwise show the selected favorite
  const [selected, setSelected] = useState<Favorite | null>(null);

  // Reload favorites every time we come back from another screen
  useFocusEffect(
    useCallback(() => {
      refreshFavorites();
    }, [refreshFavorites])
  );

  const lat = selected?.latitude ?? coords?.latitude ?? FALLBACK.latitude;
  const lon = selected?.longitude ?? coords?.longitude ?? FALLBACK.longitude;
  const { weather, loading, error, refresh } = useWeather(lat, lon);

  const title = selected ? selected.city : locLoading ? 'Locating...' : city;

  const handleRemove = async (fav: Favorite) => {
    await removeFavorite(fav.id);
    if (selected?.id === fav.id) setSelected(null);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}
    >
      <View style={styles.header}>
        <Text style={[styles.hello, { color: colors.text }]}>Hello, {displayName}</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={() => router.push('/settings' as any)}>
            <Text style={[styles.headerLink, { color: colors.primary }]}>Settings</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={signOut}>
            <Text style={[styles.headerLink, { color: colors.danger }]}>Log out</Text>
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.searchButton, { backgroundColor: colors.primary }]}
        onPress={() => router.push('/search' as any)}
      >
        <Text style={styles.searchButtonText}>+ Search a city</Text>
      </TouchableOpacity>

      <Text style={[styles.sectionSmall, { color: colors.subtext }]}>Places</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips}>
        <TouchableOpacity
          style={[
            styles.chip,
            { backgroundColor: colors.card, borderColor: colors.border },
            !selected && { backgroundColor: colors.primary, borderColor: colors.primary },
          ]}
          onPress={() => setSelected(null)}
        >
          <Text style={{ color: !selected ? '#fff' : colors.text, fontWeight: !selected ? '600' : '400' }}>
            My location
          </Text>
        </TouchableOpacity>
        {favorites.map((fav) => {
          const active = selected?.id === fav.id;
          return (
            <TouchableOpacity
              key={fav.id}
              style={[
                styles.chip,
                { backgroundColor: colors.card, borderColor: colors.border },
                active && { backgroundColor: colors.primary, borderColor: colors.primary },
              ]}
              onPress={() => setSelected(fav)}
            >
              <Text style={{ color: active ? '#fff' : colors.text, fontWeight: active ? '600' : '400' }}>
                {fav.city}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {selected ? (
        <TouchableOpacity onPress={() => handleRemove(selected)}>
          <Text style={[styles.remove, { color: colors.danger }]}>
            Remove {selected.city} from favorites
          </Text>
        </TouchableOpacity>
      ) : null}

      <Text style={[styles.city, { color: colors.text }]}>{title}</Text>
      {!selected && usingDefault && locError ? (
        <Text style={styles.notice}>{locError}</Text>
      ) : null}

      {loading && !weather ? <ActivityIndicator size="large" color={colors.primary} /> : null}
      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

      {weather ? (
        <>
          <Text style={[styles.temp, { color: colors.primary }]}>
            {formatTemp(weather.temperature)}
          </Text>
          <Text style={[styles.desc, { color: colors.text }]}>{describeWeather(weather.code)}</Text>
          <Text style={[styles.details, { color: colors.subtext }]}>
            Humidity {weather.humidity}%  ·  Wind {formatWind(weather.windSpeed)}
          </Text>

          <Text style={[styles.section, { color: colors.text }]}>7-day forecast</Text>
          {weather.daily.map((d) => (
            <View key={d.date} style={[styles.row, { backgroundColor: colors.card }]}>
              <Text style={[styles.rowDate, { color: colors.subtext }]}>{d.date}</Text>
              <Text style={[styles.rowDesc, { color: colors.text }]}>{describeWeather(d.code)}</Text>
              <Text style={[styles.rowTemp, { color: colors.text }]}>
                {formatTemp(d.min)} / {formatTemp(d.max)}
              </Text>
              <Text style={[styles.rowRain, { color: colors.primary }]}>{d.rainChance}%</Text>
            </View>
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 24, paddingTop: 56 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hello: { fontSize: 15, fontWeight: '600' },
  headerRight: { flexDirection: 'row' },
  headerLink: { fontWeight: '600', marginLeft: 16 },
  searchButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  searchButtonText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  sectionSmall: { fontSize: 13, marginTop: 16, marginBottom: 8 },
  chips: { flexGrow: 0 },
  chip: {
    borderWidth: 1,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginRight: 8,
  },
  remove: { fontSize: 13, textAlign: 'center', marginTop: 12 },
  city: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginTop: 20 },
  notice: { textAlign: 'center', color: '#b26a00', fontSize: 12, marginTop: 4 },
  temp: { fontSize: 64, fontWeight: '300', textAlign: 'center' },
  desc: { fontSize: 20, textAlign: 'center' },
  details: { textAlign: 'center', marginTop: 8, marginBottom: 24 },
  error: { textAlign: 'center', marginVertical: 12 },
  section: { fontSize: 18, fontWeight: '600', marginBottom: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  rowDate: { width: 90, fontSize: 13 },
  rowDesc: { flex: 1, fontSize: 14 },
  rowTemp: { width: 90, textAlign: 'right', fontSize: 14 },
  rowRain: { width: 44, textAlign: 'right', fontSize: 13 },
});