import React, { useState, useEffect } from 'react';
import { X, Loader2, Save } from 'lucide-react';
import { useServiceCategories, useCreateServiceRecord, useUpdateServiceRecord } from '../hooks/useServiceRecords';
import { usePlaces } from '../hooks/usePlaces';
import t from '../i18n/cs';
import { cn, todayDateString } from '../lib/utils';
import type { ServiceRecord } from '../types';

interface ServiceRecordFormProps {
  carId: string;
  record?: ServiceRecord;
  estimatedMileage?: number;
  onSave: () => void;
  onCancel: () => void;
}

export default function ServiceRecordForm({
  carId,
  record,
  estimatedMileage,
  onSave,
  onCancel,
}: ServiceRecordFormProps) {
  const { categories, loading: categoriesLoading } = useServiceCategories();
  const createRecord = useCreateServiceRecord();
  const updateRecord = useUpdateServiceRecord();
  const { places: garages, addPlace: addGarage } = usePlaces('garage');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [categoryId, setCategoryId] = useState(record?.category_id || '');
  const [recordDate, setRecordDate] = useState(
    record?.record_date || todayDateString()
  );
  const [mileage, setMileage] = useState(record?.mileage?.toString() || (estimatedMileage ? String(estimatedMileage) : ''));
  const [cost, setCost] = useState(record?.cost?.toString() || '');
  const [description, setDescription] = useState(record?.description || '');
  const [notes, setNotes] = useState(record?.notes || '');
  const [garageName, setGarageName] = useState(record?.garage_name || '');

  const isEditing = !!record;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const data = {
      car_id: carId,
      category_id: categoryId || null,
      record_date: recordDate,
      mileage: mileage ? parseInt(mileage, 10) : null,
      cost: cost ? parseFloat(cost) : null,
      description: description || null,
      notes: notes || null,
      garage_name: garageName || null,
    };

    try {
      if (isEditing) {
        await updateRecord(record.id, data);
      } else {
        await createRecord(data);
      }
      // Save garage to shared places
      if (garageName.trim()) {
        addGarage(garageName.trim());
      }
      onSave();
    } catch (err: any) {
      setError(err.message || 'Chyba při ukládání záznamu');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onCancel}
      />

      {/* Modal */}
      <div className="relative w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white flex items-center justify-between px-5 py-4 border-b border-gray-100 rounded-t-2xl z-10">
          <h2 className="text-lg font-semibold text-gray-900">
            {isEditing ? t.service.editRecord : t.service.addRecord}
          </h2>
          <button
            onClick={onCancel}
            className="p-1 rounded-full hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t.service.category}
            </label>
            {categoriesLoading ? (
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <Loader2 className="w-4 h-4 animate-spin" />
                {t.app.loading}
              </div>
            ) : (
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">-- Vyberte kategorii --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t.service.date}
            </label>
            <input
              type="date"
              value={recordDate}
              onChange={(e) => setRecordDate(e.target.value)}
              required
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Mileage */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t.service.mileage}
            </label>
            <input
              type="number"
              value={mileage}
              onChange={(e) => setMileage(e.target.value)}
              min={0}
              placeholder="např. 85000"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Cost */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Cena (Kč)
            </label>
            <div className="relative">
              <input
                type="number"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                min={0}
                step="1"
                placeholder="např. 3 500"
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 pr-10 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">Kč</span>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t.service.description}
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Popis provedené práce..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t.service.notes}
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Další poznámky..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
            />
          </div>

          {/* Garage with suggestions */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t.service.garage}
            </label>
            <input
              type="text"
              value={garageName}
              onChange={(e) => setGarageName(e.target.value)}
              placeholder="Název servisu nebo dílny"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            {garages.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {garages.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGarageName(g.name)}
                    className={cn(
                      'px-2.5 py-1 text-xs rounded-full border transition-colors',
                      garageName === g.name
                        ? 'bg-blue-100 border-blue-300 text-blue-700'
                        : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                    )}
                  >
                    {g.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {t.app.save}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              {t.app.cancel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
