import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

interface Place {
  id: string;
  name: string;
  place_type: 'garage' | 'station';
}

export function usePlaces(placeType: 'garage' | 'station') {
  const [places, setPlaces] = useState<Place[]>([]);

  const fetchPlaces = useCallback(async () => {
    const { data } = await supabase
      .from('places')
      .select('*')
      .eq('place_type', placeType)
      .order('name');

    if (data) setPlaces(data as Place[]);
  }, [placeType]);

  useEffect(() => {
    fetchPlaces();
  }, [fetchPlaces]);

  const addPlace = useCallback(async (name: string) => {
    if (!name.trim()) return;
    const { error } = await supabase
      .from('places')
      .upsert({ name: name.trim(), place_type: placeType }, { onConflict: 'name,place_type' });

    if (!error) fetchPlaces();
  }, [placeType, fetchPlaces]);

  return { places, addPlace, refetch: fetchPlaces };
}
