import React, { useState, useEffect } from 'react';
import { X, Loader2, Save, FlaskConical, GaugeCircle, ChevronDown } from 'lucide-react';
import {
  useCreateFuelRecord,
  useUpdateFuelRecord,
} from '../hooks/useFuelRecords';
import { usePlaces } from '../hooks/usePlaces';
import t from '../i18n/cs';
import { cn, todayDateString } from '../lib/utils';
import type { FuelRecord } from '../types';

const FUEL_TYPE_OPTIONS = [
  { value: 'nafta', label: 'Nafta' },
  { value: 'premium_nafta', label: 'Prém. nafta' },
  { value: 'natural_95', label: 'Nat 95' },
  { value: 'natural_98', label: 'Nat 98' },
  { value: 'lpg', label: 'LPG' },
  { value: 'cng', label: 'CNG' },
  { value: 'elektrina', label: 'Elektřina' },
] as const;

function getDefaultFuelType(carFuelType: string | null | undefined): string {
  switch (carFuelType) {
    case 'diesel': return 'nafta';
    case 'petrol': return 'natural_95';
    case 'lpg': return 'lpg';
    case 'cng': return 'cng';
    case 'electric': return 'elektrina';
    case 'hybrid':
    case 'plugin_hybrid': return 'natural_95';
    default: return 'nafta';
  }
}

function parseAdditive(notes: string | null): { additive: string; restNotes: string } {
  if (!notes) return { additive: '', restNotes: '' };
  const match = notes.match(/^\[ADITIVUM: (.+?)\]\s*/);
  if (match) return { additive: match[1], restNotes: notes.slice(match[0].length) };
  return { additive: '', restNotes: notes };
}

function buildNotes(additive: string, notes: string): string | null {
  const parts: string[] = [];
  if (additive.trim()) parts.push(`[ADITIVUM: ${additive.trim()}]`);
  if (notes.trim()) parts.push(notes.trim());
  return parts.length > 0 ? parts.join(' ') : null;
}

function fuelTypeLabel(value: string): string {
  return FUEL_TYPE_OPTIONS.find((o) => o.value === value)?.label || value;
}

interface FuelRecordFormProps {
  carId: string;
  carFuelType?: string | null;
  lastFuelType?: string | null;
  record?: FuelRecord;
  estimatedMileage?: number;
  onSave: () => void;
  onCancel: () => void;
}

export default function FuelRecordForm({
  carId,
  carFuelType,
  lastFuelType,
  record,
  estimatedMileage,
  onSave,
  onCancel,
}: FuelRecordFormProps) {
  const createRecord = useCreateFuelRecord();
  const updateRecord = useUpdateFuelRecord();
  const { places: stations, addPlace: addStation } = usePlaces('station');

  const isEditing = !!record;
  const today = todayDateString();

  // Fuel type: editing → record value, new → last record's type, fallback → car default
  const defaultFuelType = record?.fuel_type || lastFuelType || getDefaultFuelType(carFuelType);

  const [formDate, setFormDate] = useState(record?.record_date || today);
  const [formMileage, setFormMileage] = useState(record ? String(record.mileage) : (estimatedMileage ? String(estimatedMileage) : ''));
  const [formLiters, setFormLiters] = useState(record ? String(record.liters) : '');
  const [formPricePerLiter, setFormPricePerLiter] = useState(record ? String(record.price_per_liter) : '');
  const [formTotalCost, setFormTotalCost] = useState(record ? String(record.total_cost) : '');
  const [formStation, setFormStation] = useState(record?.station_name || '');
  const [formFullTank, setFormFullTank] = useState(record ? record.is_full_tank : true);
  const [formFuelType, setFormFuelType] = useState(defaultFuelType);
  const [formHasAdditive, setFormHasAdditive] = useState(false);
  const [formAdditiveName, setFormAdditiveName] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showMore, setShowMore] = useState(false);

  // Auto-expand "more" section when editing with extra data
  useEffect(() => {
    if (record?.notes) {
      const { additive, restNotes } = parseAdditive(record.notes);
      if (additive) {
        setFormHasAdditive(true);
        setFormAdditiveName(additive);
      }
      if (restNotes) setShowMore(true);
      setFormNotes(restNotes);
    }
    if (record && record.fuel_type !== getDefaultFuelType(carFuelType)) {
      setShowMore(true);
    }
  }, [record]);

  const handleLitersChange = (value: string) => {
    setFormLiters(value);
    if (value && formTotalCost) {
      const liters = parseFloat(value);
      const total = parseFloat(formTotalCost);
      if (liters > 0) setFormPricePerLiter((total / liters).toFixed(2));
    }
  };

  const handleTotalCostChange = (value: string) => {
    setFormTotalCost(value);
    if (formLiters && value) {
      const liters = parseFloat(formLiters);
      const total = parseFloat(value);
      if (liters > 0) setFormPricePerLiter((total / liters).toFixed(2));
    }
  };

  const handlePricePerLiterChange = (value: string) => {
    setFormPricePerLiter(value);
    if (formLiters && value) {
      const liters = parseFloat(formLiters);
      const price = parseFloat(value);
      if (liters > 0 && price > 0) setFormTotalCost((liters * price).toFixed(2));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formLiters || (!formTotalCost && !formPricePerLiter)) {
      setError('Vyplňte litry a cenu');
      return;
    }

    const liters = parseFloat(formLiters);
    const totalCost = formTotalCost
      ? parseFloat(formTotalCost)
      : liters * parseFloat(formPricePerLiter);
    const pricePerLiter = liters > 0 ? totalCost / liters : 0;

    const mileageValue = formMileage ? parseInt(formMileage, 10) : null;

    setSaving(true);

    const notes = buildNotes(formHasAdditive ? formAdditiveName : '', formNotes);

    const data = {
      car_id: carId,
      record_date: formDate,
      mileage: mileageValue ?? 0,
      liters,
      price_per_liter: Math.round(pricePerLiter * 100) / 100,
      total_cost: Math.round(totalCost * 100) / 100,
      fuel_type: formFuelType,
      station_name: formStation || null,
      is_full_tank: formFullTank,
      notes,
    };

    try {
      if (isEditing) {
        await updateRecord(record.id, data);
      } else {
        await createRecord(data);
      }
      if (formStation.trim()) {
        addStation(formStation.trim());
      }
      onSave();
    } catch (err: any) {
      setError(err.message || 'Chyba při ukládání');
    } finally {
      setSaving(false);
    }
  };

  const isToday = formDate === today;

  // Limit station chips to 3
  const displayedStations = stations.slice(0, 3);

  const inputCls = "w-full rounded-xl bg-gray-100/80 border-0 px-3 py-2 text-sm focus:bg-white focus:ring-2 focus:ring-blue-500/30 transition-all";

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/30 animate-overlay" onClick={onCancel} />

      <div className="relative w-full max-w-lg bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto animate-slide-up">
        {/* Handle + Header */}
        <div className="sticky top-0 bg-white rounded-t-3xl z-10">
          <div className="w-9 h-1 bg-gray-300/80 rounded-full mx-auto mt-2" />
          <div className="flex items-center justify-between px-5 py-3">
            <h2 className="text-base font-bold text-gray-900">
              {isEditing ? 'Upravit tankování' : 'Tankování'}
            </h2>
            <button onClick={onCancel} className="p-1.5 rounded-full hover:bg-gray-100 active:scale-90 transition-all">
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="px-5 pb-5 space-y-3">
          {error && (
            <div className="bg-red-50 rounded-xl p-2.5 text-xs text-red-700 font-medium">{error}</div>
          )}

          {/* Row 1: Liters + Total Cost (the two main numbers from receipt) */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-1">Litry *</label>
              <div className="relative">
                <input type="number" value={formLiters} onChange={(e) => handleLitersChange(e.target.value)}
                  required min={0} step="0.01" placeholder="0,00" inputMode="decimal"
                  className={cn(inputCls, "pr-6 text-lg font-semibold")} />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-medium">l</span>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-1">Celkem *</label>
              <div className="relative">
                <input type="number" value={formTotalCost} onChange={(e) => handleTotalCostChange(e.target.value)}
                  min={0} step="1" placeholder="0" inputMode="numeric"
                  className={cn(inputCls, "pr-8 text-lg font-semibold")} />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-medium">Kč</span>
              </div>
            </div>
          </div>

          {/* Row 2: Mileage (optional) + Price per liter (computed) */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-1">Stav km</label>
              <input type="number" value={formMileage} onChange={(e) => setFormMileage(e.target.value)}
                min={0} placeholder="volitelné" inputMode="numeric"
                className={inputCls} />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-1">Kč/l</label>
              <div className="relative">
                <input type="number" value={formPricePerLiter} onChange={(e) => handlePricePerLiterChange(e.target.value)}
                  min={0} step="0.01" placeholder="auto" inputMode="decimal"
                  className={cn(inputCls, "bg-gray-50/60 pr-9")} />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-gray-400">Kč/l</span>
              </div>
            </div>
          </div>

          {/* Station quick select (max 3 chips) */}
          {displayedStations.length > 0 && (
            <div>
              <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Stanice</label>
              <div className="flex flex-wrap gap-1.5">
                {displayedStations.map((s) => (
                  <button key={s.id} type="button" onClick={() => setFormStation(formStation === s.name ? '' : s.name)}
                    className={cn(
                      'px-3 py-1.5 text-xs rounded-full font-medium transition-all active:scale-95',
                      formStation === s.name
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-gray-100 text-gray-600'
                    )}>
                    {s.name}
                  </button>
                ))}
                <button type="button"
                  onClick={() => {
                    setFormStation('');
                    setShowMore(true);
                  }}
                  className="px-3 py-1.5 text-xs rounded-full font-medium bg-gray-100 text-gray-400">
                  Jiná…
                </button>
              </div>
            </div>
          )}

          {/* Station text input if no suggestions or "Jiná" selected */}
          {(displayedStations.length === 0 || (showMore && !displayedStations.some(s => s.name === formStation))) && (
            <div>
              <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-1">Stanice</label>
              <input type="text" value={formStation} onChange={(e) => setFormStation(e.target.value)}
                placeholder="Název čerpací stanice"
                className={inputCls} />
            </div>
          )}

          {/* Full tank toggle + Additive toggle + date (inline row) */}
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setFormFullTank(!formFullTank)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all active:scale-95',
                formFullTank
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-500'
              )}>
              <GaugeCircle className="w-4 h-4" />
              {t.fuel.fullTank}
            </button>

            <button type="button" onClick={() => setFormHasAdditive(!formHasAdditive)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all active:scale-95',
                formHasAdditive
                  ? 'bg-purple-100 text-purple-700'
                  : 'bg-gray-100 text-gray-500'
              )}>
              <FlaskConical className="w-3.5 h-3.5" />
              Aditivum
            </button>

            <div className="flex-1" />

            <div className="flex items-center gap-1.5">
              {isToday && <span className="text-[10px] font-semibold text-green-600">Dnes</span>}
              <input type="date" value={formDate} onChange={(e) => setFormDate(e.target.value)}
                required
                className="rounded-xl bg-gray-100/80 border-0 px-2.5 py-2 text-xs text-gray-600 focus:bg-white focus:ring-2 focus:ring-blue-500/30 transition-all" />
            </div>
          </div>

          {/* Additive name input (shown inline when toggled) */}
          {formHasAdditive && (
            <input type="text" value={formAdditiveName} onChange={(e) => setFormAdditiveName(e.target.value)}
              placeholder="Název aditivu"
              className={inputCls} />
          )}

          {/* Expandable "More" section */}
          <button
            type="button"
            onClick={() => setShowMore(!showMore)}
            className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 py-1"
          >
            <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", showMore && "rotate-180")} />
            Více možností
          </button>

          {showMore && (
            <div className="space-y-3 animate-fade-in">
              {/* Fuel type */}
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                  Palivo: <span className="text-gray-700 normal-case">{fuelTypeLabel(formFuelType)}</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {FUEL_TYPE_OPTIONS.map((opt) => (
                    <button key={opt.value} type="button" onClick={() => setFormFuelType(opt.value)}
                      className={cn(
                        'px-2.5 py-1 text-[11px] rounded-lg font-medium transition-all active:scale-95',
                        formFuelType === opt.value
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-500'
                      )}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <input type="text" value={formNotes} onChange={(e) => setFormNotes(e.target.value)}
                placeholder="Poznámky (volitelné)"
                className={inputCls} />
            </div>
          )}

          {/* Submit */}
          <button type="submit" disabled={saving}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white text-sm font-bold rounded-2xl hover:bg-blue-700 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Ukládám…' : 'Uložit tankování'}
          </button>
        </form>
      </div>
    </div>
  );
}
