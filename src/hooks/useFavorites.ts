import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { useCallback, useEffect, useState } from 'react';

export type Favorite = {
  id: string;
  city: string;
  latitude: number;
  longitude: number;
};

export function useFavorites() {
  const { user } = useAuth();
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) {
      setFavorites([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('favorites')
      .select('id, city, latitude, longitude')
      .order('created_at', { ascending: false });

    if (error) setError(error.message);
    else setFavorites(data ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const addFavorite = async (city: string, latitude: number, longitude: number) => {
    const { error } = await supabase
      .from('favorites')
      .insert({ city, latitude, longitude });
    if (error) {
      // 23505 = this city is already a favorite
      return error.code === '23505' ? 'Already in your favorites.' : error.message;
    }
    await load();
    return null;
  };

  const removeFavorite = async (id: string) => {
    const { error } = await supabase.from('favorites').delete().eq('id', id);
    if (error) return error.message;
    setFavorites((current) => current.filter((f) => f.id !== id));
    return null;
  };

  return { favorites, loading, error, addFavorite, removeFavorite, refresh: load };
}