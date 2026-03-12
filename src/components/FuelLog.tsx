import React, { useState, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Fuel,
  Loader2,
  Pencil,
  Trash2,
  Plus,
  Car,
  TrendingDown,
  ChevronDown,
  Banknote,
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import {
  useFuelRecords, useDeleteFuelRecord, useFuelStats,
} from '../hooks/useFuelRecords';
import { useConsumptionHistory } from '../hooks/useDashboard';
import FuelRecordForm from './FuelRecordForm';
import t from '../i18n/cs';
import { formatDate, formatPrice, formatMileage, formatNumber, cn } from '../lib/utils';
import type { FuelRecord, LayoutContext } from '../types';

const FUEL_TYPE_OPTIONS = [
  { value: 'nafta', label: 'Nafta' },
  { value: 'premium_nafta', label: 'Prémiová nafta' },
  { value: 'natural_95', label: 'Natural 95' },
  { value: 'natural_98', label: 'Natural 98' },
  { value: 'lpg', label: 'LPG' },
  { value: 'cng', label: 'CNG' },
  { value: 'elektrina', label: 'Elektřina' },
] as const;

function parseAdditive(notes: string | null): { additive: string; restNotes: string } {
  if (!notes) return { additive: '', restNotes: '' };
  const match = notes.match(/^\[ADITIVUM: (.+?)\]\s*/);
  if (match) return { additive: match[1], restNotes: notes.slice(match[0].length) };
  return { additive: '', restNotes: notes };
}

export default function FuelLog() {
  const { selectedCar } = useOutletContext<LayoutContext>();
  const carId = selectedCar?.id || '';
  const { records, loading, error, refetch } = useFuelRecords(carId);
  const deleteRecord = useDeleteFuelRecord();
  const stats = useFuelStats(carId);
  const { history: consumptionHistory } = useConsumptionHistory(carId);

  const [showForm, setShowForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState<FuelRecord | undefined>();
  const [displayCount, setDisplayCount] = useState(20);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [chartPoints, setChartPoints] = useState(10);
  const [priceChartPoints, setPriceChartPoints] = useState(20);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Estimate mileage for new records
  const estimatedMileage = useMemo(() => {
    if (!records.length) return undefined;
    const lastRecord = records[0];
    if (stats.avgConsumption > 0) {
      const lastFullTank = records.find((r) => r.is_full_tank);
      const estimatedTankSize = lastFullTank ? lastFullTank.liters : 50;
      const estimatedRange = Math.round((estimatedTankSize / stats.avgConsumption) * 100);
      return lastRecord.mileage + estimatedRange;
    }
    return lastRecord.mileage + 500;
  }, [records, stats.avgConsumption]);

  const handleFormSave = () => {
    setShowForm(false);
    setEditingRecord(undefined);
    refetch();
  };

  const handleEdit = (record: FuelRecord) => {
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

  const displayedRecords = records.slice(0, displayCount);
  const hasMore = records.length > displayCount;

  const fuelTypeLabel = (value: string | null) => {
    const opt = FUEL_TYPE_OPTIONS.find((o) => o.value === value);
    return opt ? opt.label : value;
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

  const chartData = useMemo(() => {
    const data = chartPoints === 0
      ? consumptionHistory
      : consumptionHistory.slice(-chartPoints);
    return data.map((p) => ({
      date: formatDate(p.date),
      consumption: p.consumption,
    }));
  }, [consumptionHistory, chartPoints]);

  // Price per liter chart: records are sorted desc, reverse for chronological
  const priceChartData = useMemo(() => {
    const sorted = [...records].reverse();
    const data = priceChartPoints === 0
      ? sorted
      : sorted.slice(-priceChartPoints);
    return data.map((r) => ({
      date: formatDate(r.record_date),
      price: r.price_per_liter,
    }));
  }, [records, priceChartPoints]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">{t.fuel.title}</h1>
      </div>

      {/* Stats Card */}
      {!stats.loading && (stats.avgConsumption > 0 || stats.totalFuelCost > 0) && (
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-xl border border-gray-200 p-3 text-center">
            <div className="text-xs text-gray-500 mb-1">{t.fuel.avgConsumption}</div>
            <div className="text-lg font-bold text-gray-900">
              {stats.avgConsumption > 0 ? `${formatNumber(stats.avgConsumption, 1)} l` : '-'}
            </div>
            <div className="text-xs text-gray-400">/100km</div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3 text-center">
            <div className="text-xs text-gray-500 mb-1">{t.fuel.totalCost}</div>
            <div className="text-lg font-bold text-gray-900">{formatPrice(stats.totalFuelCost)}</div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3 text-center">
            <div className="text-xs text-gray-500 mb-1">Celkem litrů</div>
            <div className="text-lg font-bold text-gray-900">{formatNumber(stats.totalLiters, 1)} l</div>
          </div>
        </div>
      )}

      {/* Consumption Chart */}
      {chartData.length >= 2 && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              <TrendingDown className="w-4 h-4" />
              Graf spotřeby (l/100km)
            </h3>
            <div className="flex gap-1">
              {[
                { label: '10', value: 10 },
                { label: '25', value: 25 },
                { label: '50', value: 50 },
                { label: 'Vše', value: 0 },
              ].map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setChartPoints(opt.value)}
                  className={cn(
                    'px-2 py-1 text-xs rounded-md font-medium transition-colors',
                    chartPoints === opt.value
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-500 hover:bg-gray-100'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9ca3af' }} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} tickLine={false} axisLine={false} domain={['dataMin - 1', 'dataMax + 1']} />
                <Tooltip formatter={(value: number) => [`${value} l/100km`, 'Spotřeba']} labelStyle={{ fontSize: 12 }} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Line type="monotone" dataKey="consumption" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4, fill: '#3b82f6' }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Price per liter Chart */}
      {priceChartData.length >= 2 && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              <Banknote className="w-4 h-4" />
              Cena za litr (Kč/l)
            </h3>
            <div className="flex gap-1">
              {[
                { label: '20', value: 20 },
                { label: '50', value: 50 },
                { label: 'Vše', value: 0 },
              ].map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setPriceChartPoints(opt.value)}
                  className={cn(
                    'px-2 py-1 text-xs rounded-md font-medium transition-colors',
                    priceChartPoints === opt.value
                      ? 'bg-green-100 text-green-700'
                      : 'text-gray-500 hover:bg-gray-100'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={priceChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9ca3af' }} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} tickLine={false} axisLine={false} domain={['dataMin - 1', 'dataMax + 1']} />
                <Tooltip formatter={(value: number) => [`${formatNumber(value, 2)} Kč/l`, 'Cena']} labelStyle={{ fontSize: 12 }} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Line type="monotone" dataKey="price" stroke="#22c55e" strokeWidth={2} dot={{ r: 3, fill: '#22c55e' }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
          {t.app.error}: {error}
        </div>
      )}

      {!loading && !error && records.length === 0 && (
        <div className="text-center py-8">
          <Fuel className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p className="text-gray-500">{t.fuel.noRecords}</p>
        </div>
      )}

      {/* Fuel History */}
      {!loading && displayedRecords.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-700">Historie tankování</h3>
          {displayedRecords.map((record) => {
            const { additive, restNotes } = parseAdditive(record.notes);
            const isExpanded = expandedId === record.id;
            return (
              <div key={record.id} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : record.id)}
                  className="w-full text-left p-3 hover:bg-gray-50/50 active:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-green-50 text-green-600 shrink-0">
                        <Fuel className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-gray-900">
                          {formatNumber(record.liters, 2)} l
                          <span className="text-gray-400 font-normal mx-1">|</span>
                          {formatNumber(record.price_per_liter, 2)} Kč/l
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-500 flex-wrap">
                          <span>{formatDate(record.record_date)}</span>
                          {record.mileage > 0 && <span>{formatMileage(record.mileage)}</span>}
                          {record.station_name && <span className="text-gray-400">{record.station_name}</span>}
                        </div>
                        <div className="flex flex-wrap gap-1 mt-0.5">
                          {!record.is_full_tank && (
                            <span className="inline-block px-1.5 py-0.5 text-[10px] font-medium bg-yellow-100 text-yellow-700 rounded">Částečné</span>
                          )}
                          {additive && (
                            <span className="inline-block px-1.5 py-0.5 text-[10px] font-medium bg-purple-100 text-purple-700 rounded">Aditivum</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ml-3">
                      <span className="text-sm font-semibold text-gray-900">{formatPrice(record.total_cost)}</span>
                      <ChevronDown className={cn("w-4 h-4 text-gray-300 transition-transform", isExpanded && "rotate-180")} />
                    </div>
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-3 pb-3 pt-0 animate-fade-in">
                    <div className="border-t border-gray-100 pt-3 space-y-2">
                      {record.fuel_type && (
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-gray-400 text-xs font-medium w-16 shrink-0">Palivo</span>
                          <span className="text-gray-700">{fuelTypeLabel(record.fuel_type)}</span>
                        </div>
                      )}
                      {record.station_name && (
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-gray-400 text-xs font-medium w-16 shrink-0">Stanice</span>
                          <span className="text-gray-700">{record.station_name}</span>
                        </div>
                      )}
                      {record.mileage > 0 && (
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-gray-400 text-xs font-medium w-16 shrink-0">Km</span>
                          <span className="text-gray-700">{formatMileage(record.mileage)}</span>
                        </div>
                      )}
                      {additive && (
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-gray-400 text-xs font-medium w-16 shrink-0">Aditivum</span>
                          <span className="text-gray-700">{additive}</span>
                        </div>
                      )}
                      {restNotes && (
                        <div className="flex gap-2 text-sm">
                          <span className="text-gray-400 text-xs font-medium w-16 shrink-0 pt-0.5">Poznámka</span>
                          <span className="text-gray-700 whitespace-pre-wrap">{restNotes}</span>
                        </div>
                      )}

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
                          {deleting === record.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                          Smazat
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {hasMore && (
            <button onClick={() => setDisplayCount((prev) => prev + 20)}
              className="w-full flex items-center justify-center gap-2 py-2.5 text-sm text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors">
              <ChevronDown className="w-4 h-4" />
              Načíst další
            </button>
          )}
        </div>
      )}

      {/* Floating Action Button */}
      {!loading && (
        <button
          onClick={() => { setEditingRecord(undefined); setShowForm(true); }}
          className="fixed bottom-20 right-4 z-30 flex items-center justify-center w-14 h-14 bg-green-600 text-white rounded-full shadow-lg hover:bg-green-700 active:scale-90 transition-all"
          title={t.fuel.addEntry}
        >
          <Plus className="w-6 h-6" />
        </button>
      )}

      {/* Modal Form */}
      {showForm && (
        <FuelRecordForm
          carId={carId}
          carFuelType={selectedCar.fuel_type}
          lastFuelType={records.length > 0 ? records[0].fuel_type : null}
          record={editingRecord}
          estimatedMileage={estimatedMileage}
          onSave={handleFormSave}
          onCancel={() => { setShowForm(false); setEditingRecord(undefined); }}
        />
      )}
    </div>
  );
}
