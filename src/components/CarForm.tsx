import React, { useState } from 'react';
import {
  X,
  Loader2,
  Car,
  CarFront,
  Truck,
  Bus,
  Bike,
  type LucideIcon,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthContext';
import { cn } from '../lib/utils';
import type { Car as CarType, FuelType } from '../types';

interface CarFormProps {
  car?: CarType;
  onSave: (car: CarType) => void;
  onCancel: () => void;
}

const fuelTypeOptions: { value: FuelType; label: string }[] = [
  { value: 'petrol', label: 'Benzín' },
  { value: 'diesel', label: 'Nafta' },
  { value: 'lpg', label: 'LPG' },
  { value: 'cng', label: 'CNG' },
  { value: 'electric', label: 'Elektro' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'plugin_hybrid', label: 'Plug-in Hybrid' },
];

// Icon options for car avatar
const CAR_ICONS: { id: string; label: string; icon: LucideIcon }[] = [
  { id: 'car', label: 'Sedan', icon: Car },
  { id: 'carfront', label: 'SUV', icon: CarFront },
  { id: 'bus', label: 'Van', icon: Bus },
  { id: 'truck', label: 'Truck', icon: Truck },
  { id: 'bike', label: 'Moto', icon: Bike },
];

// Color presets for car avatar
const CAR_COLORS: { id: string; label: string; hex: string }[] = [
  { id: 'blue', label: 'Modrá', hex: '#3b82f6' },
  { id: 'red', label: 'Červená', hex: '#ef4444' },
  { id: 'green', label: 'Zelená', hex: '#22c55e' },
  { id: 'gray', label: 'Šedá', hex: '#6b7280' },
  { id: 'black', label: 'Černá', hex: '#1f2937' },
  { id: 'orange', label: 'Oranžová', hex: '#f97316' },
  { id: 'purple', label: 'Fialová', hex: '#8b5cf6' },
  { id: 'teal', label: 'Tyrkysová', hex: '#14b8a6' },
  { id: 'white', label: 'Bílá', hex: '#e5e7eb' },
];

/** Parse photo_url field: "icon:color_hex" or legacy URL */
export function parseCarAvatar(photoUrl: string | null): { icon: string; color: string } {
  if (!photoUrl || photoUrl.startsWith('http')) {
    return { icon: 'car', color: '#3b82f6' };
  }
  const [icon, color] = photoUrl.split(':');
  return { icon: icon || 'car', color: color || '#3b82f6' };
}

/** Build photo_url value from icon + color */
function buildCarAvatar(icon: string, color: string): string {
  return `${icon}:${color}`;
}

export function CarAvatarIcon({ iconId, className, style }: { iconId: string; className?: string; style?: React.CSSProperties }) {
  const entry = CAR_ICONS.find((i) => i.id === iconId);
  const Icon = entry?.icon || Car;
  return <Icon className={className} style={style} />;
}

export default function CarForm({ car, onSave, onCancel }: CarFormProps) {
  const { user } = useAuth();

  const existingAvatar = parseCarAvatar(car?.photo_url ?? null);

  const [name, setName] = useState(car?.name || '');
  const [licensePlate, setLicensePlate] = useState(car?.license_plate || '');
  const [vin, setVin] = useState(car?.vin || '');
  const [make, setMake] = useState(car?.make || '');
  const [model, setModel] = useState(car?.model || '');
  const [year, setYear] = useState<number | ''>(car?.year || '');
  const [engine, setEngine] = useState(car?.engine || '');
  const [fuelType, setFuelType] = useState<FuelType | ''>(car?.fuel_type || '');
  const [tankSize, setTankSize] = useState<number | ''>(car?.tank_size || '');
  const [color, setColor] = useState(car?.color || '');
  const [initialMileage, setInitialMileage] = useState<number | ''>(car?.initial_mileage || '');

  const [selectedIcon, setSelectedIcon] = useState(existingAvatar.icon);
  const [selectedColor, setSelectedColor] = useState(existingAvatar.color);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEditing = !!car;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Název auta je povinný.');
      return;
    }

    if (!user) return;

    setSaving(true);

    try {
      const carData = {
        name: name.trim(),
        license_plate: licensePlate.trim() || null,
        vin: vin.trim() || null,
        make: make.trim() || null,
        model: model.trim() || null,
        year: year || null,
        engine: engine.trim() || null,
        fuel_type: fuelType || null,
        tank_size: tankSize || null,
        color: color.trim() || null,
        initial_mileage: initialMileage || 0,
        current_mileage: isEditing ? car!.current_mileage : initialMileage || 0,
        photo_url: buildCarAvatar(selectedIcon, selectedColor),
      };

      if (isEditing) {
        const { data, error: updateError } = await supabase
          .from('cars')
          .update({ ...carData, updated_at: new Date().toISOString() })
          .eq('id', car!.id)
          .select()
          .single();

        if (updateError) throw updateError;
        onSave(data as CarType);
      } else {
        // Use RPC to create car + assign owner atomically
        const { data, error: rpcError } = await supabase.rpc('create_car_with_owner', {
          p_name: carData.name,
          p_license_plate: carData.license_plate,
          p_vin: carData.vin,
          p_make: carData.make,
          p_model: carData.model,
          p_year: carData.year,
          p_engine: carData.engine,
          p_fuel_type: carData.fuel_type,
          p_tank_size: carData.tank_size,
          p_color: carData.color,
          p_initial_mileage: carData.initial_mileage,
          p_photo_url: carData.photo_url,
        });

        if (rpcError) throw rpcError;
        onSave(data as CarType);
      }
    } catch (err: any) {
      setError(err.message || 'Nepodařilo se uložit auto.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">
          {isEditing ? 'Upravit auto' : 'Přidat auto'}
        </h2>
        <button
          onClick={onCancel}
          className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <X className="w-5 h-5 text-gray-500" />
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Icon & Color picker */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Ikona a barva
          </label>
          {/* Preview */}
          <div className="flex items-center gap-4 mb-3">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 transition-colors"
              style={{ backgroundColor: selectedColor + '20' }}
            >
              <CarAvatarIcon iconId={selectedIcon} className="w-8 h-8" style={{ color: selectedColor }} />
            </div>
            <div className="text-sm text-gray-500">
              Vyberte ikonu a barvu pro rychlé rozpoznání auta
            </div>
          </div>
          {/* Icons */}
          <div className="flex gap-2 mb-2">
            {CAR_ICONS.map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedIcon(opt.id)}
                  className={cn(
                    'flex flex-col items-center gap-1 px-3 py-2 rounded-xl border-2 transition-all text-xs font-medium',
                    selectedIcon === opt.id
                      ? 'border-blue-400 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-gray-50 text-gray-500 hover:border-gray-300'
                  )}
                >
                  <Icon className="w-5 h-5" />
                  {opt.label}
                </button>
              );
            })}
          </div>
          {/* Colors */}
          <div className="flex gap-2 flex-wrap">
            {CAR_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedColor(c.hex)}
                className={cn(
                  'w-8 h-8 rounded-full border-2 transition-all',
                  selectedColor === c.hex
                    ? 'border-gray-900 scale-110 ring-2 ring-offset-1 ring-gray-300'
                    : 'border-transparent hover:scale-105'
                )}
                style={{ backgroundColor: c.hex }}
                title={c.label}
              />
            ))}
          </div>
        </div>

        {/* Název */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Název auta <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder='např. "Mamčina Fabia"'
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            required
          />
        </div>

        {/* SPZ */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            SPZ (registrační značka)
          </label>
          <input
            type="text"
            value={licensePlate}
            onChange={(e) => setLicensePlate(e.target.value.toUpperCase().replace(/[^A-Z0-9 ]/g, ''))}
            placeholder="1AB 2345"
            maxLength={10}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono tracking-wider focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none uppercase"
          />
          <p className="text-xs text-gray-400 mt-1">Formát: 1AB 2345 (nový) nebo AB 12-34 (starý)</p>
        </div>

        {/* Make & Model */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Značka
            </label>
            <input
              type="text"
              value={make}
              onChange={(e) => setMake(e.target.value)}
              placeholder="Škoda"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Model
            </label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Fabia"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
          </div>
        </div>

        {/* Year & Engine */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Rok výroby
            </label>
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value ? parseInt(e.target.value) : '')}
              placeholder="2020"
              min={1900}
              max={new Date().getFullYear() + 1}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Motor
            </label>
            <input
              type="text"
              value={engine}
              onChange={(e) => setEngine(e.target.value)}
              placeholder="1.0 TSI"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
          </div>
        </div>

        {/* Fuel Type & Color */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Typ paliva
            </label>
            <select
              value={fuelType}
              onChange={(e) => setFuelType(e.target.value as FuelType)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
            >
              <option value="">Vyberte...</option>
              {fuelTypeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Barva vozu
            </label>
            <input
              type="text"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="Bílá"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
          </div>
        </div>

        {/* Tank Size */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Objem nádrže (l)
          </label>
          <input
            type="number"
            value={tankSize}
            onChange={(e) =>
              setTankSize(e.target.value ? parseInt(e.target.value) : '')
            }
            placeholder="50"
            min={1}
            max={999}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          />
        </div>

        {/* VIN */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            VIN
          </label>
          <input
            type="text"
            value={vin}
            onChange={(e) => setVin(e.target.value.toUpperCase())}
            placeholder="17 znaků (nepovinné)"
            maxLength={17}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          />
        </div>

        {/* Initial Mileage */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Počáteční km
          </label>
          <input
            type="number"
            value={initialMileage}
            onChange={(e) =>
              setInitialMileage(e.target.value ? parseInt(e.target.value) : '')
            }
            placeholder="0"
            min={0}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors text-sm"
          >
            Zrušit
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors text-sm"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Ukládám...
              </>
            ) : isEditing ? (
              'Uložit změny'
            ) : (
              'Přidat auto'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
