import React, { useState, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Plus,
  Filter,
  Pencil,
  Trash2,
  Loader2,
  Wrench,
  Car,
  Droplets,
  Zap,
  Settings,
  AlertTriangle,
  CheckCircle,
  ClipboardList,
  ChevronDown,
  type LucideIcon,
} from 'lucide-react';
import { useServiceRecords, useDeleteServiceRecord } from '../hooks/useServiceRecords';
import { useFuelRecords } from '../hooks/useFuelRecords';
import ServiceRecordForm from './ServiceRecordForm';
import t from '../i18n/cs';
import { formatDate, formatPrice, formatMileage, cn } from '../lib/utils';
import type { ServiceRecord, LayoutContext } from '../types';

// Map of icon names to lucide components
const iconMap: Record<string, LucideIcon> = {
  Wrench,
  Car,
  Droplets,
  Zap,
  Settings,
  AlertTriangle,
  CheckCircle,
  ClipboardList,
};

function DynamicIcon({ name, className }: { name: string; className?: string }) {
  const Icon = iconMap[name] || Wrench;
  return <Icon className={className} />;
}

export default function ServiceRecords() {
  const { selectedCarId, selectedCar } = useOutletContext<LayoutContext>();
  const carId = selectedCar?.id || '';
  const { records, loading, error, refetch } = useServiceRecords(carId);
  const { records: fuelRecords } = useFuelRecords(carId);
  const deleteRecord = useDeleteServiceRecord();

  // Estimate current mileage from the latest service or fuel record
  const estimatedMileage = useMemo(() => {
    const latestServiceKm = records.length > 0 ? Math.max(...records.filter(r => r.mileage).map(r => r.mileage!)) : 0;
    const latestFuelKm = fuelRecords.length > 0 ? Math.max(...fuelRecords.map(r => r.mileage)) : 0;
    const best = Math.max(latestServiceKm, latestFuelKm);
    return best > 0 ? best : undefined;
  }, [records, fuelRecords]);

  const [showForm, setShowForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ServiceRecord | undefined>();
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Get unique categories from records
  const categories = useMemo(() => {
    const catMap = new Map<string, string>();
    for (const r of records) {
      if (r.category) {
        catMap.set(r.category.id, r.category.name);
      }
    }
    return Array.from(catMap.entries());
  }, [records]);

  // Filter records
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (filterCategory && r.category_id !== filterCategory) return false;
      if (filterDateFrom && r.record_date < filterDateFrom) return false;
      if (filterDateTo && r.record_date > filterDateTo) return false;
      return true;
    });
  }, [records, filterCategory, filterDateFrom, filterDateTo]);

  const handleEdit = (record: ServiceRecord) => {
    setEditingRecord(record);
    setShowForm(true);
  };

  const handleDelete = async (recordId: string) => {
    if (!confirm('Opravdu chcete smazat tento záznam?')) return;
    setDeleting(recordId);
    try {
      await deleteRecord(recordId);
      refetch();
    } catch {
      alert('Chyba při mazání záznamu');
    } finally {
      setDeleting(null);
    }
  };

  const handleFormSave = () => {
    setShowForm(false);
    setEditingRecord(undefined);
    refetch();
  };

  const handleFormCancel = () => {
    setShowForm(false);
    setEditingRecord(undefined);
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
        <h1 className="text-xl font-bold text-gray-900">{t.service.title}</h1>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg transition-colors',
            showFilters
              ? 'bg-blue-100 text-blue-700'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          )}
        >
          <Filter className="w-4 h-4" />
          Filtr
        </button>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t.service.category}
            </label>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Všechny kategorie</option>
              {categories.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Od
              </label>
              <input
                type="date"
                value={filterDateFrom}
                onChange={(e) => setFilterDateFrom(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Do
              </label>
              <input
                type="date"
                value={filterDateTo}
                onChange={(e) => setFilterDateTo(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          {(filterCategory || filterDateFrom || filterDateTo) && (
            <button
              onClick={() => {
                setFilterCategory('');
                setFilterDateFrom('');
                setFilterDateTo('');
              }}
              className="text-sm text-blue-600 hover:text-blue-700"
            >
              Zrušit filtry
            </button>
          )}
        </div>
      )}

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
      {!loading && !error && filteredRecords.length === 0 && (
        <div className="text-center py-12">
          <Wrench className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p className="text-gray-500">{t.service.noRecords}</p>
          <button
            onClick={() => setShowForm(true)}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            {t.service.addRecord}
          </button>
        </div>
      )}

      {/* Records List */}
      {!loading && filteredRecords.length > 0 && (
        <div className="space-y-3">
          {filteredRecords.map((record) => {
            const isExpanded = expandedId === record.id;
            const hasDetail = !!(record.notes || record.garage_name);
            return (
              <div
                key={record.id}
                className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : record.id)}
                  className="w-full text-left p-4 hover:bg-gray-50/50 active:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      {/* Category icon */}
                      <div
                        className="flex items-center justify-center w-10 h-10 rounded-lg shrink-0"
                        style={{
                          backgroundColor: record.category?.color
                            ? `${record.category.color}20`
                            : '#f3f4f6',
                          color: record.category?.color || '#6b7280',
                        }}
                      >
                        <DynamicIcon
                          name={record.category?.icon || 'Wrench'}
                          className="w-5 h-5"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        {/* Category badge */}
                        {record.category && (
                          <span
                            className="inline-block px-2 py-0.5 text-xs font-medium rounded-full mb-1"
                            style={{
                              backgroundColor: record.category.color
                                ? `${record.category.color}20`
                                : '#e5e7eb',
                              color: record.category.color || '#374151',
                            }}
                          >
                            {record.category.name}
                          </span>
                        )}

                        {/* Description */}
                        {record.description && (
                          <p className="text-sm text-gray-900 font-medium">
                            {record.description}
                          </p>
                        )}

                        {/* Date and mileage */}
                        <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
                          <span>{formatDate(record.record_date)}</span>
                          {record.mileage && <span>{formatMileage(record.mileage)}</span>}
                        </div>
                      </div>
                    </div>

                    {/* Cost + chevron */}
                    <div className="flex items-center gap-2 shrink-0">
                      {record.cost != null && record.cost > 0 && (
                        <span className="text-sm font-semibold text-gray-900">
                          {formatPrice(record.cost)}
                        </span>
                      )}
                      <ChevronDown
                        className={cn(
                          'w-4 h-4 text-gray-300 transition-transform',
                          isExpanded && 'rotate-180'
                        )}
                      />
                    </div>
                  </div>
                </button>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-0 space-y-2 animate-fade-in">
                    <div className="border-t border-gray-100 pt-3 space-y-2">
                      {/* Garage */}
                      {record.garage_name && (
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-gray-400 text-xs font-medium w-16 shrink-0">Servis</span>
                          <span className="text-gray-700">{record.garage_name}</span>
                        </div>
                      )}

                      {/* Mileage (repeated for clarity in detail) */}
                      {record.mileage && (
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-gray-400 text-xs font-medium w-16 shrink-0">Km</span>
                          <span className="text-gray-700">{formatMileage(record.mileage)}</span>
                        </div>
                      )}

                      {/* Notes */}
                      {record.notes && (
                        <div className="flex gap-2 text-sm">
                          <span className="text-gray-400 text-xs font-medium w-16 shrink-0 pt-0.5">Poznámka</span>
                          <span className="text-gray-700 whitespace-pre-wrap">{record.notes}</span>
                        </div>
                      )}

                      {!hasDetail && (
                        <p className="text-xs text-gray-400 italic">Žádné další podrobnosti</p>
                      )}

                      {/* Actions */}
                      <div className="flex items-center gap-2 pt-2">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleEdit(record); }}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Upravit
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDelete(record.id); }}
                          disabled={deleting === record.id}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
                        >
                          {deleting === record.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                          Smazat
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Action Button */}
      {!loading && filteredRecords.length > 0 && (
        <button
          onClick={() => setShowForm(true)}
          className="fixed bottom-20 right-4 z-30 flex items-center justify-center w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 transition-colors"
          title={t.service.addRecord}
        >
          <Plus className="w-6 h-6" />
        </button>
      )}

      {/* Form Modal */}
      {showForm && (
        <ServiceRecordForm
          carId={carId}
          record={editingRecord}
          estimatedMileage={editingRecord ? undefined : estimatedMileage}
          onSave={handleFormSave}
          onCancel={handleFormCancel}
        />
      )}
    </div>
  );
}
