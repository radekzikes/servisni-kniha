import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthContext';
import type { Reminder } from '../types';

export function useReminders(carId: string) {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReminders = useCallback(async () => {
    if (!carId) {
      setReminders([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error: err } = await supabase
      .from('reminders')
      .select('*')
      .eq('car_id', carId)
      .order('due_date', { ascending: true });

    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }

    setReminders((data || []) as Reminder[]);
    setLoading(false);
  }, [carId]);

  useEffect(() => {
    fetchReminders();
  }, [fetchReminders]);

  const active = useMemo(
    () => reminders.filter((r) => r.is_active),
    [reminders]
  );

  const completed = useMemo(
    () => reminders.filter((r) => !r.is_active),
    [reminders]
  );

  return { reminders, active, completed, loading, error, refetch: fetchReminders };
}

export function useCreateReminder() {
  const { user } = useAuth();

  return async (reminderData: Partial<Reminder>): Promise<Reminder> => {
    if (!user) throw new Error('Uživatel není přihlášen');

    const { data, error } = await supabase
      .from('reminders')
      .insert({
        ...reminderData,
        is_active: true,
        created_by: user.id,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as Reminder;
  };
}

export function useUpdateReminder() {
  return async (
    reminderId: string,
    reminderData: Partial<Reminder>
  ): Promise<Reminder> => {
    const { data, error } = await supabase
      .from('reminders')
      .update(reminderData)
      .eq('id', reminderId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as Reminder;
  };
}

export function useDeleteReminder() {
  return async (reminderId: string): Promise<void> => {
    const { error } = await supabase
      .from('reminders')
      .delete()
      .eq('id', reminderId);

    if (error) throw new Error(error.message);
  };
}

export function useCompleteReminder() {
  const { user } = useAuth();

  return async (reminder: Reminder): Promise<void> => {
    if (!user) throw new Error('Uživatel není přihlášen');

    // Mark current reminder as completed
    const { error } = await supabase
      .from('reminders')
      .update({
        is_active: false,
        last_completed_at: new Date().toISOString(),
      })
      .eq('id', reminder.id);

    if (error) throw new Error(error.message);

    // Auto-create next reminder if repeat is set
    const hasRepeat = reminder.repeat_months || reminder.repeat_km;
    if (hasRepeat) {
      let newDueDate: string | null = null;
      let newDueMileage: number | null = null;

      if (reminder.repeat_months && reminder.due_date) {
        const date = new Date(reminder.due_date);
        date.setMonth(date.getMonth() + reminder.repeat_months);
        newDueDate = date.toISOString().split('T')[0];
      }

      if (reminder.repeat_km && reminder.due_mileage) {
        newDueMileage = reminder.due_mileage + reminder.repeat_km;
      }

      const { error: createError } = await supabase
        .from('reminders')
        .insert({
          car_id: reminder.car_id,
          reminder_type: reminder.reminder_type,
          title: reminder.title,
          due_date: newDueDate,
          due_mileage: newDueMileage,
          repeat_months: reminder.repeat_months,
          repeat_km: reminder.repeat_km,
          is_active: true,
          notify_days_before: reminder.notify_days_before,
          created_by: user.id,
        });

      if (createError) throw new Error(createError.message);
    }
  };
}
