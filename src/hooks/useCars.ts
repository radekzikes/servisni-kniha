import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthContext';
import type { Car, CarUser, UserProfile } from '../types';

export function useCars() {
  const { user } = useAuth();
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCars = useCallback(async () => {
    if (!user) {
      setCars([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error: err } = await supabase
      .from('car_users')
      .select('car_id, cars(*)')
      .eq('user_id', user.id);

    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }

    const carList = (data || [])
      .map((cu: any) => cu.cars as Car)
      .filter(Boolean);

    setCars(carList);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchCars();
  }, [fetchCars]);

  return { cars, loading, error, refetch: fetchCars };
}

export function useCarDetail(carId: string) {
  const [car, setCar] = useState<Car | null>(null);
  const [users, setUsers] = useState<CarUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCar = useCallback(async () => {
    if (!carId) {
      setCar(null);
      setUsers([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const [carRes, usersRes] = await Promise.all([
      supabase.from('cars').select('*').eq('id', carId).single(),
      supabase
        .from('car_users')
        .select('*, user_profile:user_profiles(*)')
        .eq('car_id', carId),
    ]);

    if (carRes.error) {
      setError(carRes.error.message);
      setLoading(false);
      return;
    }

    setCar(carRes.data as Car);
    setUsers(
      (usersRes.data || []).map((cu: any) => ({
        ...cu,
        user_profile: cu.user_profile as UserProfile | undefined,
      })) as CarUser[]
    );
    setLoading(false);
  }, [carId]);

  useEffect(() => {
    fetchCar();
  }, [fetchCar]);

  return { car, users, loading, error, refetch: fetchCar };
}

export function useCreateCar() {
  const { user } = useAuth();

  return async (carData: Partial<Car>): Promise<Car> => {
    if (!user) throw new Error('Uživatel není přihlášen');

    const { data, error } = await supabase
      .from('cars')
      .insert({ ...carData, created_by: user.id })
      .select()
      .single();

    if (error) throw new Error(error.message);

    // Add owner entry to car_users
    const { error: cuError } = await supabase
      .from('car_users')
      .insert({ car_id: data.id, user_id: user.id, role: 'owner' });

    if (cuError) throw new Error(cuError.message);

    return data as Car;
  };
}

export function useUpdateCar() {
  return async (carId: string, carData: Partial<Car>): Promise<Car> => {
    const { data, error } = await supabase
      .from('cars')
      .update(carData)
      .eq('id', carId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as Car;
  };
}

export function useDeleteCar() {
  return async (carId: string): Promise<void> => {
    const { error } = await supabase.from('cars').delete().eq('id', carId);
    if (error) throw new Error(error.message);
  };
}

export function useCarUsers(carId: string) {
  const [users, setUsers] = useState<(CarUser & { user_profile?: UserProfile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    if (!carId) {
      setUsers([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error: err } = await supabase
      .from('car_users')
      .select('*, user_profile:user_profiles(*)')
      .eq('car_id', carId);

    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }

    setUsers(
      (data || []).map((cu: any) => ({
        car_id: cu.car_id,
        user_id: cu.user_id,
        role: cu.role,
        created_at: cu.created_at,
        user_profile: cu.user_profile ?? undefined,
      }))
    );
    setLoading(false);
  }, [carId]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  return { users, loading, error, refetch: fetchUsers };
}

export function useAddCarUser() {
  return async (carId: string, userId: string, role: CarUser['role'] = 'viewer'): Promise<void> => {
    const { error } = await supabase
      .from('car_users')
      .insert({ car_id: carId, user_id: userId, role });

    if (error) throw new Error(error.message);
  };
}

export function useRemoveCarUser() {
  return async (carId: string, userId: string): Promise<void> => {
    const { error } = await supabase
      .from('car_users')
      .delete()
      .eq('car_id', carId)
      .eq('user_id', userId);

    if (error) throw new Error(error.message);
  };
}

export function useUpdateCarUserRole() {
  return async (carId: string, userId: string, role: CarUser['role']): Promise<void> => {
    const { error } = await supabase
      .from('car_users')
      .update({ role })
      .eq('car_id', carId)
      .eq('user_id', userId);

    if (error) throw new Error(error.message);
  };
}
