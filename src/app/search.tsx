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
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Search a city</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.close}>Close</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.input}
          placeholder="e.g. Paris"
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={search}
          returnKeyType="search"
        />
        <TouchableOpacity style={styles.button} onPress={search} disabled={busy}>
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
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.sub}>
                {[item.admin1, item.country].filter(Boolean).join(', ')}
              </Text>
            </View>
            <TouchableOpacity onPress={() => save(item)}>
              <Text style={styles.add}>+ Favorite</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f2f7fd', padding: 24, paddingTop: 56 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold' },
  close: { color: '#208AEF', fontWeight: '600' },
  searchRow: { flexDirection: 'row', marginTop: 20, marginBottom: 12 },
  input: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginRight: 8,
  },
  button: {
    backgroundColor: '#208AEF',
    paddingHorizontal: 16,
    borderRadius: 8,
    justifyContent: 'center',
  },
  buttonText: { color: '#fff', fontWeight: '600' },
  message: { textAlign: 'center', color: '#b26a00', marginBottom: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  name: { fontSize: 16, fontWeight: '600' },
  sub: { fontSize: 12, color: '#666' },
  add: { color: '#208AEF', fontWeight: '600' },
});