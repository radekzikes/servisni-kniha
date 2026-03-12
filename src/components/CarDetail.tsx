import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, NavLink, useOutletContext } from 'react-router-dom';
import {
  Car,
  Wrench,
  Fuel,
  FileText,
  Bell,
  Share2,
  Pencil,
  Trash2,
  ArrowLeft,
  Gauge,
  DollarSign,
  Calendar,
  Loader2,
  MapPin,
  LayoutDashboard,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthContext';
import t from '../i18n/cs';
import type { Car as CarType, CarUser, LayoutContext } from '../types';
import { formatPrice, formatDate, formatMileage, cn } from '../lib/utils';
import CarForm, { parseCarAvatar, CarAvatarIcon } from './CarForm';
import CarShareDialog from './CarShareDialog';

export default function CarDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { refreshCars } = useOutletContext<LayoutContext>();

  const [car, setCar] = useState<CarType | null>(null);
  const [userRole, setUserRole] = useState<'owner' | 'editor' | 'viewer' | null>(null);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [totalServiceCost, setTotalServiceCost] = useState(0);
  const [totalFuelCost, setTotalFuelCost] = useState(0);
  const [lastServiceDate, setLastServiceDate] = useState<string | null>(null);

  useEffect(() => {
    if (!id || !user) return;

    async function fetchCar() {
      setLoading(true);

      const [carRes, roleRes, serviceRes, fuelRes] = await Promise.all([
        supabase.from('cars').select('*').eq('id', id!).single(),
        supabase
          .from('car_users')
          .select('role')
          .eq('car_id', id!)
          .eq('user_id', user!.id)
          .single(),
        supabase
          .from('service_records')
          .select('cost, record_date')
          .eq('car_id', id!)
          .order('record_date', { ascending: false }),
        supabase
          .from('fuel_records')
          .select('total_cost')
          .eq('car_id', id!),
      ]);

      if (carRes.data) setCar(carRes.data as CarType);
      if (roleRes.data) setUserRole(roleRes.data.role as 'owner' | 'editor' | 'viewer');

      const services = serviceRes.data || [];
      const fuels = fuelRes.data || [];

      setTotalServiceCost(services.reduce((sum: number, s: any) => sum + (s.cost || 0), 0));
      setTotalFuelCost(fuels.reduce((sum: number, f: any) => sum + f.total_cost, 0));
      setLastServiceDate(services.length > 0 ? services[0].record_date : null);

      setLoading(false);
    }

    fetchCar();
  }, [id, user]);

  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);

    try {
      // Delete related records first
      await Promise.all([
        supabase.from('service_records').delete().eq('car_id', id),
        supabase.from('fuel_records').delete().eq('car_id', id),
        supabase.from('car_documents').delete().eq('car_id', id),
        supabase.from('reminders').delete().eq('car_id', id),
        supabase.from('car_users').delete().eq('car_id', id),
      ]);

      await supabase.from('cars').delete().eq('id', id);
      refreshCars();
      navigate('/cars', { replace: true });
    } catch (err) {
      console.error('Delete error:', err);
    } finally {
      setDeleting(false);
    }
  };

  const handleSave = (updatedCar: CarType) => {
    setCar(updatedCar);
    setShowEdit(false);
    refreshCars();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (!car) {
    return (
      <div className="text-center py-20">
        <Car className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Auto nenalezeno</h2>
        <button
          onClick={() => navigate('/cars')}
          className="text-blue-600 hover:underline text-sm"
        >
          Zpět na seznam aut
        </button>
      </div>
    );
  }

  const tabs = [
    { to: `/cars/${id}`, icon: LayoutDashboard, label: 'Přehled', end: true },
    { to: `/service`, icon: Wrench, label: 'Servis' },
    { to: `/fuel`, icon: Fuel, label: 'Tankování' },
    { to: `/documents`, icon: FileText, label: 'Dokumenty' },
    { to: `/reminders`, icon: Bell, label: 'Upozornění' },
  ];

  const canEdit = userRole === 'owner' || userRole === 'editor';

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <button
        onClick={() => navigate('/cars')}
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Zpět na auta
      </button>

      {/* Car Header */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {/* Avatar */}
        {(() => {
          const avatar = parseCarAvatar(car.photo_url);
          return (
            <div
              className="h-40 sm:h-48 flex items-center justify-center overflow-hidden"
              style={{ backgroundColor: avatar.color + '15' }}
            >
              <CarAvatarIcon
                iconId={avatar.icon}
                className="w-20 h-20"
                style={{ color: avatar.color }}
              />
            </div>
          );
        })()}

        <div className="p-4 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-2xl font-bold text-gray-900 truncate">{car.name}</h1>

              <div className="flex flex-wrap items-center gap-2 mt-2">
                {car.license_plate && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 rounded-md text-sm font-mono font-bold text-gray-700">
                    <MapPin className="w-3.5 h-3.5" />
                    {car.license_plate}
                  </span>
                )}
                <span className="text-sm text-gray-500">
                  {[car.make, car.model, car.year].filter(Boolean).join(' ')}
                </span>
              </div>

              <div className="flex items-center gap-1 mt-2 text-sm text-gray-600">
                <Gauge className="w-4 h-4" />
                <span>{formatMileage(car.current_mileage)}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 shrink-0">
              {userRole === 'owner' && (
                <button
                  onClick={() => setShowShare(true)}
                  className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
                  title="Sdílet"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              )}
              {canEdit && (
                <button
                  onClick={() => setShowEdit(true)}
                  className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
                  title="Upravit"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              )}
              {userRole === 'owner' && (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="p-2 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 transition-colors"
                  title="Smazat"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4 text-center">
          <DollarSign className="w-5 h-5 text-orange-500 mx-auto mb-1" />
          <div className="text-xs text-gray-500">Servis celkem</div>
          <div className="text-sm sm:text-base font-bold text-gray-900 truncate">
            {formatPrice(totalServiceCost)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4 text-center">
          <Fuel className="w-5 h-5 text-green-500 mx-auto mb-1" />
          <div className="text-xs text-gray-500">Palivo celkem</div>
          <div className="text-sm sm:text-base font-bold text-gray-900 truncate">
            {formatPrice(totalFuelCost)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4 text-center">
          <Calendar className="w-5 h-5 text-blue-500 mx-auto mb-1" />
          <div className="text-xs text-gray-500">Poslední servis</div>
          <div className="text-sm sm:text-base font-bold text-gray-900 truncate">
            {lastServiceDate ? formatDate(lastServiceDate) : '---'}
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex overflow-x-auto gap-1 bg-white rounded-xl border border-gray-200 p-1 shadow-sm">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors',
                isActive
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              )
            }
          >
            <tab.icon className="w-4 h-4" />
            <span className="hidden sm:inline">{tab.label}</span>
          </NavLink>
        ))}
      </div>

      {/* Delete Confirmation */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setShowDeleteConfirm(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Smazat auto?</h3>
            <p className="text-sm text-gray-500 mb-6">
              Opravdu chcete smazat <strong>{car.name}</strong>? Tato akce je nevratná
              a smaže všechny záznamy, dokumenty a upozornění.
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors text-sm"
              >
                Zrušit
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 disabled:opacity-60 transition-colors text-sm"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Mažu...
                  </>
                ) : (
                  'Smazat'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setShowEdit(false)}
          />
          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-xl">
            <CarForm
              car={car}
              onSave={handleSave}
              onCancel={() => setShowEdit(false)}
            />
          </div>
        </div>
      )}

      {/* Share Dialog */}
      {showShare && (
        <CarShareDialog
          car={car}
          isOpen={showShare}
          onClose={() => setShowShare(false)}
        />
      )}
    </div>
  );
}
