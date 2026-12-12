import { useAuth } from '@/context/AuthContext';
import { useLocation } from '@/hooks/useLocation';
import { describeWeather, useWeather } from '@/hooks/useWeather';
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
  const { user, signOut } = useAuth();
  const { coords, city, loading: locLoading, usingDefault, error: locError } = useLocation();

  const lat = coords?.latitude ?? FALLBACK.latitude;
  const lon = coords?.longitude ?? FALLBACK.longitude;
  const { weather, loading, error, refresh } = useWeather(lat, lon);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} />}
    >
      <View style={styles.header}>
        <Text style={styles.email}>{user?.email}</Text>
        <TouchableOpacity onPress={signOut}>
          <Text style={styles.logout}>Log out</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.city}>{locLoading ? 'Locating...' : city}</Text>
      {usingDefault && locError ? <Text style={styles.notice}>{locError}</Text> : null}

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
  email: { color: '#666', fontSize: 13 },
  logout: { color: '#d33', fontWeight: '600' },
  city: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginTop: 24 },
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