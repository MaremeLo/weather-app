import { useSettings } from '@/context/SettingsContext';
import { useFavorites } from '@/hooks/useFavorites';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

type Result = {
  id: number;
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
};

export default function SearchScreen() {
  const router = useRouter();
  const { colors } = useSettings();
  const { addFavorite } = useFavorites();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const search = async () => {
    const text = query.trim();
    if (text.length < 2) {
      setMessage('Type at least 2 letters.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          text
        )}&count=8&language=en&format=json`
      );
      const data = await res.json();
      setResults(data.results ?? []);
      if (!data.results) setMessage('No city found.');
    } catch {
      setMessage('Search failed. Check your connection.');
    }
    setBusy(false);
  };

  const save = async (item: Result) => {
    const label = item.country ? `${item.name}, ${item.country}` : item.name;
    const error = await addFavorite(label, item.latitude, item.longitude);
    setMessage(error ?? `${label} added to your favorites.`);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Search a city</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: colors.primary, fontWeight: '600' }}>Close</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchRow}>
        <TextInput
          style={[
            styles.input,
            { backgroundColor: colors.card, borderColor: colors.border, color: colors.text },
          ]}
          placeholder="e.g. Paris"
          placeholderTextColor={colors.subtext}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={search}
          returnKeyType="search"
        />
        <TouchableOpacity
          style={[styles.button, { backgroundColor: colors.primary }]}
          onPress={search}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Search</Text>
          )}
        </TouchableOpacity>
      </View>

      {message ? <Text style={styles.message}>{message}</Text> : null}

      <FlatList
        data={results}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <View style={[styles.row, { backgroundColor: colors.card }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
              <Text style={[styles.sub, { color: colors.subtext }]}>
                {[item.admin1, item.country].filter(Boolean).join(', ')}
              </Text>
            </View>
            <TouchableOpacity onPress={() => save(item)}>
              <Text style={{ color: colors.primary, fontWeight: '600' }}>+ Favorite</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, paddingTop: 56 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold' },
  searchRow: { flexDirection: 'row', marginTop: 20, marginBottom: 12 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginRight: 8,
  },
  button: {
    paddingHorizontal: 16,
    borderRadius: 8,
    justifyContent: 'center',
  },
  buttonText: { color: '#fff', fontWeight: '600' },
  message: { textAlign: 'center', color: '#b26a00', marginBottom: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  name: { fontSize: 16, fontWeight: '600' },
  sub: { fontSize: 12 },
});