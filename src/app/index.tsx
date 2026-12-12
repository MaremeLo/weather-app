import { useAuth } from '@/context/AuthContext';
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
  const { coords, city, loading: locLoading, usingDefault, error: locError } = useLocation();
  const { favorites, removeFavorite, refresh: refreshFavorites } = useFavorites();

  // Name from sign up, or the part of the email before the @
  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    '';

  // null = show my GPS location, otherwise show the selected favorite
  const [selected, setSelected] = useState<Favorite | null>(null);

  // Reload favorites every time we come back from the search screen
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
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}
    >
      <View style={styles.header}>
        <Text style={styles.email}>Hello, {displayName}</Text>
        <TouchableOpacity onPress={signOut}>
          <Text style={styles.logout}>Log out</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.searchButton} onPress={() => router.push('/search' as any)}>
        <Text style={styles.searchButtonText}>+ Search a city</Text>
      </TouchableOpacity>

      <Text style={styles.sectionSmall}>Places</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips}>
        <TouchableOpacity
          style={[styles.chip, !selected && styles.chipActive]}
          onPress={() => setSelected(null)}
        >
          <Text style={[styles.chipText, !selected && styles.chipTextActive]}>My location</Text>
        </TouchableOpacity>
        {favorites.map((fav) => {
          const active = selected?.id === fav.id;
          return (
            <TouchableOpacity
              key={fav.id}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setSelected(fav)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{fav.city}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {selected ? (
        <TouchableOpacity onPress={() => handleRemove(selected)}>
          <Text style={styles.remove}>Remove {selected.city} from favorites</Text>
        </TouchableOpacity>
      ) : null}

      <Text style={styles.city}>{title}</Text>
      {!selected && usingDefault && locError ? (
        <Text style={styles.notice}>{locError}</Text>
      ) : null}

      {loading && !weather ? <ActivityIndicator size="large" color="#208AEF" /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {weather ? (
        <>
          <Text style={styles.temp}>{Math.round(weather.temperature)}°C</Text>
          <Text style={styles.desc}>{describeWeather(weather.code)}</Text>
          <Text style={styles.details}>
            Humidity {weather.humidity}%  ·  Wind {weather.windSpeed} km/h
          </Text>

          <Text style={styles.section}>7-day forecast</Text>
          {weather.daily.map((d) => (
            <View key={d.date} style={styles.row}>
              <Text style={styles.rowDate}>{d.date}</Text>
              <Text style={styles.rowDesc}>{describeWeather(d.code)}</Text>
              <Text style={styles.rowTemp}>
                {Math.round(d.min)}° / {Math.round(d.max)}°
              </Text>
              <Text style={styles.rowRain}>{d.rainChance}%</Text>
            </View>
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f2f7fd' },
  content: { padding: 24, paddingTop: 56 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  email: { color: '#333', fontSize: 15, fontWeight: '600' },
  logout: { color: '#d33', fontWeight: '600' },
  searchButton: {
    backgroundColor: '#208AEF',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  searchButtonText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  sectionSmall: { fontSize: 13, color: '#666', marginTop: 16, marginBottom: 8 },
  chips: { flexGrow: 0 },
  chip: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginRight: 8,
  },
  chipActive: { backgroundColor: '#208AEF', borderColor: '#208AEF' },
  chipText: { color: '#333', fontSize: 14 },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  remove: { color: '#d33', fontSize: 13, textAlign: 'center', marginTop: 12 },
  city: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginTop: 20 },
  notice: { textAlign: 'center', color: '#b26a00', fontSize: 12, marginTop: 4 },
  temp: { fontSize: 64, fontWeight: '300', textAlign: 'center', color: '#208AEF' },
  desc: { fontSize: 20, textAlign: 'center', color: '#333' },
  details: { textAlign: 'center', color: '#666', marginTop: 8, marginBottom: 24 },
  error: { color: '#d33', textAlign: 'center', marginVertical: 12 },
  section: { fontSize: 18, fontWeight: '600', marginBottom: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  rowDate: { width: 90, fontSize: 13, color: '#666' },
  rowDesc: { flex: 1, fontSize: 14 },
  rowTemp: { width: 80, textAlign: 'right', fontSize: 14 },
  rowRain: { width: 44, textAlign: 'right', color: '#208AEF', fontSize: 13 },
});