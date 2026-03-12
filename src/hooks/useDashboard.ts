import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import type { DashboardStats, ServiceRecord, FuelRecord } from '../types';

export function useDashboardStats(carId: string) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    if (!carId) {
      setStats(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const [serviceRes, fuelRes, carRes] = await Promise.all([
      supabase
        .from('service_records')
        .select('cost, mileage')
        .eq('car_id', carId),
      supabase
        .from('fuel_records')
        .select('total_cost, liters, mileage, is_full_tank')
        .eq('car_id', carId)
        .order('mileage', { ascending: true }),
      supabase
        .from('cars')
        .select('initial_mileage, current_mileage')
        .eq('id', carId)
        .single(),
    ]);

    if (serviceRes.error || fuelRes.error || carRes.error) {
      setError(
        serviceRes.error?.message ||
          fuelRes.error?.message ||
          carRes.error?.message ||
          'Chyba při načítání dat'
      );
      setLoading(false);
      return;
    }

    const serviceRecords = serviceRes.data || [];
    const fuelRecords = fuelRes.data || [];
    const car = carRes.data;

    const totalServiceCost = serviceRecords.reduce(
      (sum, r) => sum + (r.cost || 0),
      0
    );
    const totalFuelCost = fuelRecords.reduce(
      (sum, r) => sum + (r.total_cost || 0),
      0
    );

    // Avg consumption from full-tank records
    const fullTankRecords = fuelRecords.filter((r) => r.is_full_tank);
    let avgConsumption = 0;
    let totalLiters = 0;
    let totalKm = 0;

    for (let i = 1; i < fullTankRecords.length; i++) {
      const prev = fullTankRecords[i - 1];
      const curr = fullTankRecords[i];
      const km = curr.mileage - prev.mileage;

      if (km > 0) {
        let litersBetween = 0;
        for (const r of fuelRecords) {
          if (r.mileage > prev.mileage && r.mileage <= curr.mileage) {
            litersBetween += r.liters;
          }
        }
        totalLiters += litersBetween;
        totalKm += km;
      }
    }

    if (totalKm > 0) {
      avgConsumption = Math.round(((totalLiters / totalKm) * 100) * 10) / 10;
    }

    const totalDistance = (car?.current_mileage || 0) - (car?.initial_mileage || 0);
    const recordCount = serviceRecords.length + fuelRecords.length;

    setStats({
      totalCost: totalServiceCost + totalFuelCost,
      totalFuelCost,
      totalServiceCost,
      avgConsumption,
      totalDistance: Math.max(0, totalDistance),
      recordCount,
    });
    setLoading(false);
  }, [carId]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return { stats, loading, error, refetch: fetchStats };
}

export interface MonthlyCost {
  month: string;
  fuelCost: number;
  serviceCost: number;
}

export function useMonthlyCosts(carId: string) {
  const [costs, setCosts] = useState<MonthlyCost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCosts = useCallback(async () => {
    if (!carId) {
      setCosts([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    // Last 6 months
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const fromDate = sixMonthsAgo.toISOString().split('T')[0];

    const [serviceRes, fuelRes] = await Promise.all([
      supabase
        .from('service_records')
        .select('record_date, cost')
        .eq('car_id', carId)
        .gte('record_date', fromDate),
      supabase
        .from('fuel_records')
        .select('record_date, total_cost')
        .eq('car_id', carId)
        .gte('record_date', fromDate),
    ]);

    if (serviceRes.error || fuelRes.error) {
      setError(
        serviceRes.error?.message || fuelRes.error?.message || 'Chyba'
      );
      setLoading(false);
      return;
    }

    // Group by month
    const monthMap = new Map<string, MonthlyCost>();

    // Initialize last 6 months
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthMap.set(key, { month: key, fuelCost: 0, serviceCost: 0 });
    }

    for (const r of serviceRes.data || []) {
      const key = r.record_date.substring(0, 7);
      const entry = monthMap.get(key);
      if (entry) {
        entry.serviceCost += r.cost || 0;
      }
    }

    for (const r of fuelRes.data || []) {
      const key = r.record_date.substring(0, 7);
      const entry = monthMap.get(key);
      if (entry) {
        entry.fuelCost += r.total_cost || 0;
      }
    }

    setCosts(Array.from(monthMap.values()));
    setLoading(false);
  }, [carId]);

  useEffect(() => {
    fetchCosts();
  }, [fetchCosts]);

  return { costs, loading, error };
}

export interface RecentActivityItem {
  type: 'service' | 'fuel';
  date: string;
  description: string;
  cost: number;
  icon: string;
}

export function useRecentActivity(carId: string) {
  const [activity, setActivity] = useState<RecentActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchActivity = useCallback(async () => {
    if (!carId) {
      setActivity([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const [serviceRes, fuelRes] = await Promise.all([
      supabase
        .from('service_records')
        .select('*, category:service_categories(*)')
        .eq('car_id', carId)
        .order('record_date', { ascending: false })
        .limit(5),
      supabase
        .from('fuel_records')
        .select('*')
        .eq('car_id', carId)
        .order('record_date', { ascending: false })
        .limit(5),
    ]);

    if (serviceRes.error || fuelRes.error) {
      setError(
        serviceRes.error?.message || fuelRes.error?.message || 'Chyba'
      );
      setLoading(false);
      return;
    }

    const items: RecentActivityItem[] = [];

    for (const r of (serviceRes.data || []) as ServiceRecord[]) {
      items.push({
        type: 'service',
        date: r.record_date,
        description: r.description || r.category?.name || 'Servisní záznam',
        cost: r.cost || 0,
        icon: r.category?.icon || 'Wrench',
      });
    }

    for (const r of (fuelRes.data || []) as FuelRecord[]) {
      items.push({
        type: 'fuel',
        date: r.record_date,
        description: `${r.liters} l${r.station_name ? ` - ${r.station_name}` : ''}`,
        cost: r.total_cost,
        icon: 'Fuel',
      });
    }

    // Sort by date descending and take top 5
    items.sort((a, b) => b.date.localeCompare(a.date));
    setActivity(items.slice(0, 5));
    setLoading(false);
  }, [carId]);

  useEffect(() => {
    fetchActivity();
  }, [fetchActivity]);

  return { activity, loading, error };
}

export interface ConsumptionPoint {
  date: string;
  consumption: number;
  mileage: number;
}

export function useConsumptionHistory(carId: string) {
  const [history, setHistory] = useState<ConsumptionPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = useCallback(async () => {
    if (!carId) {
      setHistory([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error: err } = await supabase
      .from('fuel_records')
      .select('*')
      .eq('car_id', carId)
      .order('mileage', { ascending: true });

    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }

    const records = (data || []) as FuelRecord[];
    const fullTankRecords = records.filter((r) => r.is_full_tank);
    const points: ConsumptionPoint[] = [];

    for (let i = 1; i < fullTankRecords.length; i++) {
      const prev = fullTankRecords[i - 1];
      const curr = fullTankRecords[i];
      const km = curr.mileage - prev.mileage;

      if (km > 0) {
        let litersBetween = 0;
        for (const r of records) {
          if (r.mileage > prev.mileage && r.mileage <= curr.mileage) {
            litersBetween += r.liters;
          }
        }

        const consumption = Math.round(((litersBetween / km) * 100) * 10) / 10;

        points.push({
          date: curr.record_date,
          consumption,
          mileage: curr.mileage,
        });
      }
    }

    setHistory(points);
    setLoading(false);
  }, [carId]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return { history, loading, error };
}
