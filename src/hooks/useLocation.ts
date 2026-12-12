import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

// Fallback if permission is denied or GPS fails (Dakar)
const DEFAULT_COORDS = { latitude: 14.6937, longitude: -17.4441 };

export type Coords = { latitude: number; longitude: number };

async function findCityName(latitude: number, longitude: number): Promise<string> {
  // 1. Try the device's own geocoder (works on Android/iOS)
  try {
    const places = await Location.reverseGeocodeAsync({ latitude, longitude });
    const place = places[0];
    const name = place?.city || place?.subregion || place?.region;
    if (name) return name;
  } catch {
    // not supported on web, go to the backup
  }

  // 2. Backup: free reverse geocoding API (works everywhere)
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
    );
    const data = await res.json();
    const name = data.city || data.locality || data.principalSubdivision;
    if (name) return name;
  } catch {
    // ignore
  }

  return 'Your location';
}

export function useLocation() {
  const [coords, setCoords] = useState<Coords | null>(null);
  const [city, setCity] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [usingDefault, setUsingDefault] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const useFallback = (reason: string) => {
      if (cancelled) return;
      setCoords(DEFAULT_COORDS);
      setCity('Dakar');
      setUsingDefault(true);
      setError(reason);
      setLoading(false);
    };

    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          useFallback('Location permission denied. Showing Dakar.');
          return;
        }

        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (cancelled) return;

        const { latitude, longitude } = position.coords;
        setCoords({ latitude, longitude });

        const name = await findCityName(latitude, longitude);
        if (!cancelled) {
          setCity(name);
          setLoading(false);
        }
      } catch {
        useFallback('Could not get your location. Showing Dakar.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return { coords, city, loading, usingDefault, error };
}