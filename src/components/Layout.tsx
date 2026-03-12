import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Outlet, NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  Wrench,
  Fuel,
  FileText,
  Menu,
  ChevronDown,
  LogOut,
  Settings,
  ShieldCheck,
  Car,
  Bell,
  Download,
  HelpCircle,
  X,
  User,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthContext';
import t from '../i18n/cs';
import type { Car as CarType, LayoutContext } from '../types';
import { cn } from '../lib/utils';
import { parseCarAvatar, CarAvatarIcon } from './CarForm';

const SELECTED_CAR_KEY = 'servisniKniha_selectedCarId';

export default function Layout() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [cars, setCars] = useState<CarType[]>([]);
  const [selectedCarId, setSelectedCarId] = useState<string | null>(
    searchParams.get('carId') || localStorage.getItem(SELECTED_CAR_KEY)
  );
  const [carDropdownOpen, setCarDropdownOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const carDropdownRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const selectedCar = cars.find((c) => c.id === selectedCarId) || cars[0] || null;

  const fetchCars = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('car_users')
      .select('car_id, cars(*)')
      .eq('user_id', user.id);

    if (data) {
      const carList = data
        .map((cu: any) => cu.cars as CarType)
        .filter(Boolean);
      setCars(carList);

      if (carList.length > 0) {
        const currentExists = carList.some((c) => c.id === selectedCarId);
        if (!selectedCarId || !currentExists) {
          selectCar(carList[0].id);
        }
      } else {
        setSelectedCarId(null);
        localStorage.removeItem(SELECTED_CAR_KEY);
      }
    }
  }, [user]);

  useEffect(() => {
    fetchCars();
  }, [fetchCars]);

  const selectCar = useCallback(
    (carId: string) => {
      setSelectedCarId(carId);
      localStorage.setItem(SELECTED_CAR_KEY, carId);
      setSearchParams((prev) => {
        prev.set('carId', carId);
        return prev;
      });
      setCarDropdownOpen(false);
    },
    [setSearchParams]
  );

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (carDropdownRef.current && !carDropdownRef.current.contains(e.target as Node)) {
        setCarDropdownOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: t.nav.dashboard },
    { to: '/service', icon: Wrench, label: t.nav.service },
    { to: '/fuel', icon: Fuel, label: t.nav.fuel },
    { to: '/documents', icon: FileText, label: t.nav.documents },
  ];

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header - Glass effect */}
      <header className="sticky top-0 z-40 flex items-center justify-between h-14 px-4 glass border-b border-gray-200/50">
        {/* Logo */}
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2.5 min-w-0 active:scale-95 transition-transform"
        >
          <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center">
            <Car className="w-4.5 h-4.5 text-white" />
          </div>
          <span className="text-base font-bold text-gray-900 hidden sm:inline truncate">
            {t.app.title}
          </span>
        </button>

        {/* Car Switcher */}
        <div ref={carDropdownRef} className="relative flex-1 max-w-[200px] mx-3">
          <button
            onClick={() => setCarDropdownOpen(!carDropdownOpen)}
            className="flex items-center justify-center gap-2 w-full px-3 py-1.5 text-sm font-semibold text-gray-700 bg-gray-100/80 rounded-xl hover:bg-gray-200/80 active:scale-[0.97] transition-all truncate"
          >
            {selectedCar ? (
              <>
                {(() => {
                  const av = parseCarAvatar(selectedCar.photo_url);
                  return <CarAvatarIcon iconId={av.icon} className="w-4 h-4 shrink-0" style={{ color: av.color }} />;
                })()}
                <span className="truncate">{selectedCar.name}</span>
              </>
            ) : (
              <>
                <Car className="w-4 h-4 shrink-0" />
                <span className="truncate">Vyberte auto</span>
              </>
            )}
            <ChevronDown className={cn('w-3.5 h-3.5 shrink-0 transition-transform', carDropdownOpen && 'rotate-180')} />
          </button>

          {carDropdownOpen && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-lg shadow-gray-200/80 border border-gray-100 py-1.5 z-50 max-h-64 overflow-y-auto animate-scale-in">
              {cars.map((car) => {
                const av = parseCarAvatar(car.photo_url);
                return (
                  <button
                    key={car.id}
                    onClick={() => selectCar(car.id)}
                    className={cn(
                      'flex items-center gap-3 w-full px-3.5 py-2.5 text-sm text-left transition-colors rounded-xl mx-1',
                      car.id === selectedCarId ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-50'
                    )}
                    style={{ width: 'calc(100% - 8px)' }}
                  >
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                      style={{ backgroundColor: av.color + '18' }}
                    >
                      <CarAvatarIcon iconId={av.icon} className="w-4 h-4" style={{ color: av.color }} />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{car.name}</div>
                      {car.license_plate && (
                        <div className="text-xs text-gray-400 font-mono">{car.license_plate}</div>
                      )}
                    </div>
                  </button>
                );
              })}
              {cars.length === 0 && (
                <div className="px-4 py-3 text-sm text-gray-400 text-center">
                  Zatím nemáte žádné auto
                </div>
              )}
              <div className="border-t border-gray-100 mt-1.5 pt-1.5 mx-1">
                <button
                  onClick={() => {
                    setCarDropdownOpen(false);
                    navigate('/cars');
                  }}
                  className="flex items-center gap-2.5 w-full px-3.5 py-2.5 text-sm font-medium text-blue-600 hover:bg-blue-50 rounded-xl transition-colors"
                  style={{ width: 'calc(100% - 8px)' }}
                >
                  <Settings className="w-4 h-4" />
                  Spravovat auta
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Menu */}
        <div ref={userMenuRef} className="relative">
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 text-white text-sm font-semibold active:scale-90 transition-transform shadow-sm"
          >
            {profile?.display_name?.charAt(0).toUpperCase() || <User className="w-4 h-4" />}
          </button>

          {userMenuOpen && (
            <div className="absolute top-full right-0 mt-2 w-56 bg-white rounded-2xl shadow-lg shadow-gray-200/80 border border-gray-100 py-1.5 z-50 animate-scale-in">
              <div className="px-4 py-2.5 border-b border-gray-100">
                <div className="text-sm font-semibold text-gray-900 truncate">
                  {profile?.display_name || 'Uživatel'}
                </div>
                <div className="text-xs text-gray-400 truncate">{user?.email}</div>
              </div>
              <div className="py-1">
                <button
                  onClick={() => {
                    setUserMenuOpen(false);
                    navigate('/settings');
                  }}
                  className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <Settings className="w-4 h-4 text-gray-400" />
                  Nastavení
                </button>
                {profile?.is_admin && (
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      navigate('/admin');
                    }}
                    className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4 text-gray-400" />
                    Administrace
                  </button>
                )}
              </div>
              <div className="border-t border-gray-100 pt-1">
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Odhlásit se
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pb-20">
        <div className="max-w-5xl mx-auto px-4 py-4 sm:py-6">
          <Outlet context={{ selectedCarId, selectedCar, cars, refreshCars: fetchCars } as LayoutContext} />
        </div>
      </main>

      {/* Bottom Navigation - Glass effect */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 glass border-t border-gray-200/50">
        <div className="flex items-center justify-around h-16 max-w-lg mx-auto pb-[env(safe-area-inset-bottom)]">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-2xl text-[11px] font-semibold transition-all',
                  isActive
                    ? 'text-blue-600'
                    : 'text-gray-400 active:text-gray-600'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <div className={cn(
                    'flex items-center justify-center w-10 h-7 rounded-full transition-all duration-200',
                    isActive && 'bg-blue-100'
                  )}>
                    <item.icon className={cn('w-[18px] h-[18px]', isActive && 'text-blue-600')} />
                  </div>
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          ))}

          {/* More button */}
          <button
            onClick={() => setMoreMenuOpen(true)}
            className="flex flex-col items-center gap-0.5 px-3 py-1.5 text-[11px] font-semibold text-gray-400 active:text-gray-600 transition-colors"
          >
            <div className="flex items-center justify-center w-10 h-7 rounded-full">
              <Menu className="w-[18px] h-[18px]" />
            </div>
            <span>Více</span>
          </button>
        </div>
      </nav>

      {/* More Menu (Bottom Sheet) */}
      {moreMenuOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <div
            className="absolute inset-0 bg-black/30 animate-overlay"
            onClick={() => setMoreMenuOpen(false)}
          />
          <div className="relative w-full max-w-lg bg-white rounded-t-3xl shadow-2xl animate-slide-up pb-[env(safe-area-inset-bottom)]">
            {/* Handle */}
            <div className="bottom-sheet-handle" />

            <div className="px-5 pt-2 pb-3">
              <h3 className="text-lg font-bold text-gray-900">Více</h3>
            </div>

            <div className="pb-4">
              {[
                { icon: Bell, label: 'Upozornění', to: '/reminders', color: 'text-orange-500 bg-orange-50' },
                { icon: Download, label: 'Tisk / Export', to: '/tisk', color: 'text-blue-500 bg-blue-50' },
                { icon: Car, label: 'Auta', to: '/cars', color: 'text-purple-500 bg-purple-50' },
                { icon: HelpCircle, label: 'Nápověda', to: '/help', color: 'text-green-500 bg-green-50' },
                { icon: Settings, label: 'Nastavení', to: '/settings', color: 'text-gray-500 bg-gray-100' },
              ].map((item) => (
                <button
                  key={item.to}
                  onClick={() => {
                    setMoreMenuOpen(false);
                    navigate(item.to);
                  }}
                  className="flex items-center gap-4 w-full px-5 py-3.5 text-left active:bg-gray-50 transition-colors"
                >
                  <div className={cn('w-10 h-10 rounded-2xl flex items-center justify-center', item.color.split(' ')[1])}>
                    <item.icon className={cn('w-5 h-5', item.color.split(' ')[0])} />
                  </div>
                  <span className="text-[15px] font-semibold text-gray-900">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
