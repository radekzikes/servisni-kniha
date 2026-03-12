import React, { useState, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { Car, Plus, MapPin, Gauge, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthContext';
import t from '../i18n/cs';
import type { Car as CarType, CarUser, LayoutContext } from '../types';
import { formatMileage } from '../lib/utils';
import CarForm, { parseCarAvatar, CarAvatarIcon } from './CarForm';

interface CarWithRole extends CarType {
  role: 'owner' | 'editor' | 'viewer';
}

const roleBadge: Record<string, { label: string; color: string }> = {
  owner: { label: 'Vlastník', color: 'bg-blue-100 text-blue-700' },
  editor: { label: 'Editor', color: 'bg-green-100 text-green-700' },
  viewer: { label: 'Prohlížeč', color: 'bg-gray-100 text-gray-600' },
};

export default function CarList() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { refreshCars: refreshLayoutCars } = useOutletContext<LayoutContext>();

  const [cars, setCars] = useState<CarWithRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const fetchCars = async () => {
    if (!user) return;
    setLoading(true);

    const { data, error } = await supabase
      .from('car_users')
      .select('role, cars(*)')
      .eq('user_id', user.id);

    if (!error && data) {
      const carList: CarWithRole[] = data
        .filter((cu: any) => cu.cars)
        .map((cu: any) => ({
          ...cu.cars,
          role: cu.role,
        }));
      setCars(carList);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchCars();
  }, [user]);

  const handleSave = () => {
    setShowForm(false);
    fetchCars();
    refreshLayoutCars();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{t.car.title}</h1>
        <button
          onClick={() => setShowForm(true)}
          className="hidden sm:inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Přidat auto
        </button>
      </div>

      {/* Car Grid */}
      {cars.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cars.map((car) => (
            <button
              key={car.id}
              onClick={() => navigate(`/cars/${car.id}`)}
              className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all text-left overflow-hidden group"
            >
              {/* Avatar */}
              {(() => {
                const avatar = parseCarAvatar(car.photo_url);
                return (
                  <div
                    className="h-32 flex items-center justify-center overflow-hidden transition-opacity group-hover:opacity-90"
                    style={{ backgroundColor: avatar.color + '15' }}
                  >
                    <CarAvatarIcon
                      iconId={avatar.icon}
                      className="w-16 h-16 transition-transform group-hover:scale-110 duration-300"
                      style={{ color: avatar.color }}
                    />
                  </div>
                );
              })()}

              {/* Info */}
              <div className="p-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="text-lg font-bold text-gray-900 truncate">
                    {car.name}
                  </h3>
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full shrink-0 ${roleBadge[car.role]?.color}`}
                  >
                    {roleBadge[car.role]?.label}
                  </span>
                </div>

                {car.license_plate && (
                  <div className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 rounded text-xs font-mono font-bold text-gray-700 mb-2">
                    <MapPin className="w-3 h-3" />
                    {car.license_plate}
                  </div>
                )}

                <div className="text-sm text-gray-500 mb-1">
                  {[car.make, car.model, car.year].filter(Boolean).join(' ') || 'Nespecifikováno'}
                </div>

                <div className="flex items-center gap-1 text-sm text-gray-600">
                  <Gauge className="w-4 h-4" />
                  <span>{formatMileage(car.current_mileage)}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      ) : (
        /* Empty state */
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
            <Car className="w-10 h-10 text-gray-300" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Žádná auta</h2>
          <p className="text-gray-500 mb-6 max-w-sm">
            Přidejte své první auto a začněte evidovat servis a tankování.
          </p>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Přidat auto
          </button>
        </div>
      )}

      {/* Floating Action Button (mobile) */}
      {cars.length > 0 && (
        <button
          onClick={() => setShowForm(true)}
          className="sm:hidden fixed right-4 bottom-20 z-30 w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 flex items-center justify-center transition-colors"
          aria-label="Přidat auto"
        >
          <Plus className="w-6 h-6" />
        </button>
      )}

      {/* Car Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setShowForm(false)}
          />
          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-xl">
            <CarForm
              onSave={handleSave}
              onCancel={() => setShowForm(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
