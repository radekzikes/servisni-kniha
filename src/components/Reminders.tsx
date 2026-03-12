import React, { useState, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Bell,
  Plus,
  Loader2,
  Pencil,
  Trash2,
  CheckCircle,
  X,
  Save,
  Car,
  Shield,
  Droplets,
  Disc,
  Tag,
  Timer,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  useReminders,
  useCreateReminder,
  useUpdateReminder,
  useDeleteReminder,
  useCompleteReminder,
} from '../hooks/useReminders';
import t from '../i18n/cs';
import { formatDate, daysUntil, cn } from '../lib/utils';
import type { Reminder, ReminderType, LayoutContext } from '../types';

const REMINDER_TYPES: { value: ReminderType; label: string; icon: React.ElementType }[] = [
  { value: 'stk', label: t.reminder.types.stk, icon: Shield },
  { value: 'oil_change', label: t.reminder.types.oil_change, icon: Droplets },
  { value: 'insurance', label: t.reminder.types.insurance, icon: Shield },
  { value: 'highway_sticker', label: t.reminder.types.highway_sticker, icon: Tag },
  { value: 'tire_swap', label: t.reminder.types.tire_swap, icon: Disc },
  { value: 'emissions', label: t.reminder.types.emissions, icon: Timer },
  { value: 'custom', label: t.reminder.types.custom, icon: Bell },
];

const AUTO_TITLES: Record<ReminderType, string> = {
  stk: 'STK',
  oil_change: 'Výměna oleje',
  insurance: 'Pojištění',
  highway_sticker: 'Dálniční známka',
  tire_swap: 'Přezutí pneumatik',
  emissions: 'Emise',
  custom: '',
};

function getReminderIcon(type: ReminderType): React.ElementType {
  return REMINDER_TYPES.find((rt) => rt.value === type)?.icon || Bell;
}

function getReminderTypeLabel(type: ReminderType): string {
  return REMINDER_TYPES.find((rt) => rt.value === type)?.label || type;
}

export default function Reminders() {
  const { selectedCarId, selectedCar } = useOutletContext<LayoutContext>();
  const carId = selectedCar?.id || '';
  const { active, completed, loading, error, refetch } = useReminders(carId);
  const createReminder = useCreateReminder();
  const updateReminder = useUpdateReminder();
  const deleteReminder = useDeleteReminder();
  const completeReminder = useCompleteReminder();

  const [showForm, setShowForm] = useState(false);
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(null);
  const [showCompleted, setShowCompleted] = useState(false);
  const [completing, setCompleting] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  // Form state
  const [formType, setFormType] = useState<ReminderType>('custom');
  const [formTitle, setFormTitle] = useState('');
  const [formDueDate, setFormDueDate] = useState('');
  const [formDueMileage, setFormDueMileage] = useState('');
  const [formRepeatMonths, setFormRepeatMonths] = useState('');
  const [formRepeatKm, setFormRepeatKm] = useState('');
  const [formNotifyDays, setFormNotifyDays] = useState('30');
  const [formSaving, setFormSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Sort active reminders by urgency
  const sortedActive = useMemo(() => {
    return [...active].sort((a, b) => {
      const aDays = a.due_date ? daysUntil(a.due_date) : Infinity;
      const bDays = b.due_date ? daysUntil(b.due_date) : Infinity;
      return aDays - bDays;
    });
  }, [active]);

  const resetForm = () => {
    setFormType('custom');
    setFormTitle('');
    setFormDueDate('');
    setFormDueMileage('');
    setFormRepeatMonths('');
    setFormRepeatKm('');
    setFormNotifyDays('30');
    setFormError(null);
    setEditingReminder(null);
  };

  const openAddForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (reminder: Reminder) => {
    setEditingReminder(reminder);
    setFormType(reminder.reminder_type);
    setFormTitle(reminder.title);
    setFormDueDate(reminder.due_date || '');
    setFormDueMileage(reminder.due_mileage?.toString() || '');
    setFormRepeatMonths(reminder.repeat_months?.toString() || '');
    setFormRepeatKm(reminder.repeat_km?.toString() || '');
    setFormNotifyDays(reminder.notify_days_before.toString());
    setShowForm(true);
  };

  const handleTypeChange = (type: ReminderType) => {
    setFormType(type);
    if (!formTitle || AUTO_TITLES[formType as ReminderType] === formTitle) {
      setFormTitle(AUTO_TITLES[type] || '');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formTitle.trim()) {
      setFormError('Vyplňte název připomínky');
      return;
    }

    if (!formDueDate && !formDueMileage) {
      setFormError('Zadejte datum splnění nebo km splnění');
      return;
    }

    setFormSaving(true);

    const data: Partial<Reminder> = {
      car_id: carId,
      reminder_type: formType,
      title: formTitle.trim(),
      due_date: formDueDate || null,
      due_mileage: formDueMileage ? parseInt(formDueMileage, 10) : null,
      repeat_months: formRepeatMonths ? parseInt(formRepeatMonths, 10) : null,
      repeat_km: formRepeatKm ? parseInt(formRepeatKm, 10) : null,
      notify_days_before: parseInt(formNotifyDays, 10) || 30,
    };

    try {
      if (editingReminder) {
        await updateReminder(editingReminder.id, data);
      } else {
        await createReminder(data);
      }
      setShowForm(false);
      resetForm();
      refetch();
    } catch (err: any) {
      setFormError(err.message || 'Chyba při ukládání');
    } finally {
      setFormSaving(false);
    }
  };

  const handleComplete = async (reminder: Reminder) => {
    setCompleting(reminder.id);
    try {
      await completeReminder(reminder);
      refetch();
    } catch {
      alert('Chyba při dokončování připomínky');
    } finally {
      setCompleting(null);
    }
  };

  const handleDelete = async (reminderId: string) => {
    if (!confirm('Opravdu chcete smazat tuto připomínku?')) return;
    setDeleting(reminderId);
    try {
      await deleteReminder(reminderId);
      refetch();
    } catch {
      alert('Chyba při mazání připomínky');
    } finally {
      setDeleting(null);
    }
  };

  if (!selectedCar) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Car className="w-12 h-12 text-gray-300 mb-4" />
        <h2 className="text-lg font-semibold text-gray-600">Nejprve vyberte nebo přidejte auto</h2>
        <p className="text-sm text-gray-400 mt-1">Pro zobrazení záznamů vyberte auto v horním menu</p>
        <a href="/cars" className="mt-4 text-blue-600 hover:underline text-sm">Spravovat auta</a>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">{t.reminder.title}</h1>
        <button
          onClick={openAddForm}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Přidat upozornění
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
          {t.app.error}: {error}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && sortedActive.length === 0 && completed.length === 0 && (
        <div className="text-center py-12">
          <Bell className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p className="text-gray-500">Zatím žádné připomínky</p>
          <button
            onClick={openAddForm}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Přidat upozornění
          </button>
        </div>
      )}

      {/* Active Reminders */}
      {!loading && sortedActive.length > 0 && (
        <div className="space-y-3">
          {sortedActive.map((reminder) => {
            const Icon = getReminderIcon(reminder.reminder_type);
            const days = reminder.due_date ? daysUntil(reminder.due_date) : null;
            const isOverdue = days !== null && days < 0;
            const isUrgent = days !== null && days >= 0 && days <= 7;
            const isSoon = days !== null && days > 7 && days <= 30;

            // Progress bar calculation (from notify_days_before to 0)
            let progress = 0;
            if (days !== null && reminder.notify_days_before > 0) {
              progress = Math.max(
                0,
                Math.min(100, ((reminder.notify_days_before - days) / reminder.notify_days_before) * 100)
              );
            }

            return (
              <div
                key={reminder.id}
                className={cn(
                  'bg-white rounded-xl border p-4 shadow-sm',
                  isOverdue
                    ? 'border-red-300 bg-red-50/30'
                    : isUrgent
                    ? 'border-yellow-300 bg-yellow-50/30'
                    : 'border-gray-200'
                )}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      'flex items-center justify-center w-10 h-10 rounded-lg shrink-0',
                      isOverdue
                        ? 'bg-red-100 text-red-600'
                        : isUrgent
                        ? 'bg-yellow-100 text-yellow-600'
                        : 'bg-blue-100 text-blue-600'
                    )}
                  >
                    <Icon className="w-5 h-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-gray-900">
                      {reminder.title}
                    </h3>

                    {/* Countdown */}
                    <div className="mt-1">
                      {isOverdue && (
                        <span className="inline-flex items-center gap-1 text-sm font-bold text-red-600">
                          <AlertTriangle className="w-4 h-4" />
                          PROŠLÉ ({Math.abs(days!)} dní)
                        </span>
                      )}
                      {!isOverdue && days !== null && (
                        <span
                          className={cn(
                            'text-sm font-medium',
                            isUrgent ? 'text-yellow-600' : isSoon ? 'text-orange-500' : 'text-gray-600'
                          )}
                        >
                          Za {days} dní
                        </span>
                      )}
                      {reminder.due_mileage && (
                        <span className="text-sm text-gray-500 ml-2">
                          Za {reminder.due_mileage.toLocaleString('cs-CZ')} km
                        </span>
                      )}
                    </div>

                    {/* Due date/mileage info */}
                    <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
                      {reminder.due_date && (
                        <span>Datum: {formatDate(reminder.due_date)}</span>
                      )}
                      {reminder.due_mileage && (
                        <span>Km: {reminder.due_mileage.toLocaleString('cs-CZ')}</span>
                      )}
                    </div>

                    {/* Progress bar */}
                    {days !== null && (
                      <div className="mt-2 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all',
                            isOverdue
                              ? 'bg-red-500'
                              : isUrgent
                              ? 'bg-yellow-500'
                              : 'bg-blue-500'
                          )}
                          style={{ width: `${Math.min(100, progress)}%` }}
                        />
                      </div>
                    )}

                    {/* Repeat info */}
                    {(reminder.repeat_months || reminder.repeat_km) && (
                      <div className="text-xs text-gray-400 mt-1">
                        Opakuje se
                        {reminder.repeat_months && ` za ${reminder.repeat_months} měs.`}
                        {reminder.repeat_km && ` / za ${reminder.repeat_km.toLocaleString('cs-CZ')} km`}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <button
                      onClick={() => handleComplete(reminder)}
                      disabled={completing === reminder.id}
                      className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-green-700 bg-green-100 rounded-lg hover:bg-green-200 transition-colors disabled:opacity-50"
                    >
                      {completing === reminder.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle className="w-3.5 h-3.5" />
                      )}
                      Splnit
                    </button>
                    <div className="flex items-center gap-1 mt-1">
                      <button
                        onClick={() => openEditForm(reminder)}
                        className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(reminder.id)}
                        disabled={deleting === reminder.id}
                        className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                      >
                        {deleting === reminder.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Completed Reminders */}
      {!loading && completed.length > 0 && (
        <div>
          <button
            onClick={() => setShowCompleted(!showCompleted)}
            className="flex items-center gap-2 w-full px-4 py-2.5 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            {showCompleted ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
            {t.reminder.completed} ({completed.length})
          </button>

          {showCompleted && (
            <div className="mt-3 space-y-2">
              {completed.map((reminder) => {
                const Icon = getReminderIcon(reminder.reminder_type);
                return (
                  <div
                    key={reminder.id}
                    className="bg-gray-50 rounded-xl border border-gray-200 p-3 opacity-70"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-200 text-gray-500 shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-medium text-gray-600 line-through">
                          {reminder.title}
                        </h3>
                        {reminder.last_completed_at && (
                          <div className="text-xs text-gray-400">
                            Splněno: {formatDate(reminder.last_completed_at)}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => handleDelete(reminder.id)}
                        disabled={deleting === reminder.id}
                        className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Add/Edit Reminder Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => {
              setShowForm(false);
              resetForm();
            }}
          />
          <div className="relative w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white flex items-center justify-between px-5 py-4 border-b border-gray-100 rounded-t-2xl z-10">
              <h2 className="text-lg font-semibold text-gray-900">
                {editingReminder ? 'Upravit připomínku' : t.reminder.addReminder}
              </h2>
              <button
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className="p-1 rounded-full hover:bg-gray-100"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {formError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
                  {formError}
                </div>
              )}

              {/* Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t.reminder.type}
                </label>
                <select
                  value={formType}
                  onChange={(e) => handleTypeChange(e.target.value as ReminderType)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {REMINDER_TYPES.map((rt) => (
                    <option key={rt.value} value={rt.value}>
                      {rt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Název
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  required
                  placeholder="Název připomínky"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Due date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t.reminder.dueDate}
                </label>
                <input
                  type="date"
                  value={formDueDate}
                  onChange={(e) => setFormDueDate(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Due mileage */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t.reminder.dueMileage}
                </label>
                <input
                  type="number"
                  value={formDueMileage}
                  onChange={(e) => setFormDueMileage(e.target.value)}
                  min={0}
                  placeholder="např. 120000"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Repeat months */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t.reminder.repeatMonths}
                </label>
                <input
                  type="number"
                  value={formRepeatMonths}
                  onChange={(e) => setFormRepeatMonths(e.target.value)}
                  min={0}
                  placeholder="např. 24 pro STK"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Repeat km */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t.reminder.repeatKm}
                </label>
                <input
                  type="number"
                  value={formRepeatKm}
                  onChange={(e) => setFormRepeatKm(e.target.value)}
                  min={0}
                  placeholder="např. 15000 pro olej"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Notify days before */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Upozornit X dní předem
                </label>
                <input
                  type="number"
                  value={formNotifyDays}
                  onChange={(e) => setFormNotifyDays(e.target.value)}
                  min={1}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={formSaving}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {formSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  {t.app.save}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    resetForm();
                  }}
                  className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  {t.app.cancel}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
