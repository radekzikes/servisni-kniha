import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthContext';
import type { ServiceRecord, ServiceCategory } from '../types';

export function useServiceRecords(carId: string) {
  const [records, setRecords] = useState<ServiceRecord[]>([]);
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
      .from('service_records')
      .select('*, category:service_categories(*)')
      .eq('car_id', carId)
      .order('record_date', { ascending: false });

    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }

    setRecords((data || []) as ServiceRecord[]);
    setLoading(false);
  }, [carId]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  return { records, loading, error, refetch: fetchRecords };
}

export function useCreateServiceRecord() {
  const { user } = useAuth();

  return async (recordData: Partial<ServiceRecord>): Promise<ServiceRecord> => {
    if (!user) throw new Error('Uživatel není přihlášen');

    const { data, error } = await supabase
      .from('service_records')
      .insert({ ...recordData, created_by: user.id })
      .select('*, category:service_categories(*)')
      .single();

    if (error) throw new Error(error.message);
    return data as ServiceRecord;
  };
}

export function useUpdateServiceRecord() {
  return async (
    recordId: string,
    recordData: Partial<ServiceRecord>
  ): Promise<ServiceRecord> => {
    const { data, error } = await supabase
      .from('service_records')
      .update(recordData)
      .eq('id', recordId)
      .select('*, category:service_categories(*)')
      .single();

    if (error) throw new Error(error.message);
    return data as ServiceRecord;
  };
}

export function useDeleteServiceRecord() {
  return async (recordId: string): Promise<void> => {
    const { error } = await supabase
      .from('service_records')
      .delete()
      .eq('id', recordId);

    if (error) throw new Error(error.message);
  };
}

export function useServiceCategories() {
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { data, error: err } = await supabase
      .from('service_categories')
      .select('*')
      .order('sort_order', { ascending: true });

    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }

    setCategories((data || []) as ServiceCategory[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  return { categories, loading, error, refetch: fetchCategories };
}
