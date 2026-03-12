import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthContext';
import type { FuelRecord } from '../types';

export function useFuelRecords(carId: string) {
  const [records, setRecords] = useState<FuelRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRecords = useCallback(async () => {
    if (!carId) {
      setRecords([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error: err } = await supabase
      .from('fuel_records')
      .select('*')
      .eq('car_id', carId)
      .order('record_date', { ascending: false });

    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }

    setRecords((data || []) as FuelRecord[]);
    setLoading(false);
  }, [carId]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  return { records, loading, error, refetch: fetchRecords };
}

export function useCreateFuelRecord() {
  const { user } = useAuth();

  return async (recordData: Partial<FuelRecord>): Promise<FuelRecord> => {
    if (!user) throw new Error('Uživatel není přihlášen');

    const { data, error } = await supabase
      .from('fuel_records')
      .insert({ ...recordData, created_by: user.id })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as FuelRecord;
  };
}

export function useUpdateFuelRecord() {
  return async (
    recordId: string,
    recordData: Partial<FuelRecord>
  ): Promise<FuelRecord> => {
    const { data, error } = await supabase
      .from('fuel_records')
      .update(recordData)
      .eq('id', recordId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as FuelRecord;
  };
}

export function useDeleteFuelRecord() {
  return async (recordId: string): Promise<void> => {
    const { error } = await supabase
      .from('fuel_records')
      .delete()
      .eq('id', recordId);

    if (error) throw new Error(error.message);
  };
}

export function useFuelStats(carId: string) {
  const { records, loading, error } = useFuelRecords(carId);

  const stats = useMemo(() => {
    if (!records.length) {
      return {
        avgConsumption: 0,
        totalFuelCost: 0,
        totalLiters: 0,
        recentStations: [] as string[],
      };
    }

    const totalFuelCost = records.reduce((sum, r) => sum + r.total_cost, 0);
    const totalLiters = records.reduce((sum, r) => sum + r.liters, 0);

    // Calculate avg consumption from full-tank to full-tank records
    // Sort ascending by mileage for calculation
    const sorted = [...records].sort((a, b) => a.mileage - b.mileage);
    const fullTankRecords = sorted.filter((r) => r.is_full_tank);

    let totalConsumptionLiters = 0;
    let totalConsumptionKm = 0;

    for (let i = 1; i < fullTankRecords.length; i++) {
      const prev = fullTankRecords[i - 1];
      const curr = fullTankRecords[i];
      const km = curr.mileage - prev.mileage;

      if (km > 0) {
        // Sum liters between prev full tank and curr full tank (inclusive of curr)
        let litersBetween = 0;
        for (const r of sorted) {
          if (r.mileage > prev.mileage && r.mileage <= curr.mileage) {
            litersBetween += r.liters;
          }
        }

        totalConsumptionLiters += litersBetween;
        totalConsumptionKm += km;
      }
    }

    const avgConsumption =
      totalConsumptionKm > 0
        ? (totalConsumptionLiters / totalConsumptionKm) * 100
        : 0;

    // Recent unique stations
    const stationSet = new Set<string>();
    const recentStations: string[] = [];
    for (const r of records) {
      if (r.station_name && !stationSet.has(r.station_name)) {
        stationSet.add(r.station_name);
        recentStations.push(r.station_name);
        if (recentStations.length >= 5) break;
      }
    }

    return {
      avgConsumption: Math.round(avgConsumption * 10) / 10,
      totalFuelCost,
      totalLiters: Math.round(totalLiters * 100) / 100,
      recentStations,
    };
  }, [records]);

  return { ...stats, loading, error };
}
