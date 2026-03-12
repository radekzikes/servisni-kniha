import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Save,
  Loader2,
  User,
  Mail,
  Key,
  Car,
  Palette,
  Check,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthContext';
import t from '../i18n/cs';
import { cn } from '../lib/utils';
import type { Car as CarType } from '../types';

const PREFS_KEY = 'servisniKniha_preferences';

interface AppPreferences {
  defaultCarId: string | null;
  theme: 'light';
}

function loadPreferences(): AppPreferences {
  try {
    const stored = localStorage.getItem(PREFS_KEY);
    if (stored) return JSON.parse(stored);
  } catch {}
  return { defaultCarId: null, theme: 'light' };
}

function savePreferences(prefs: AppPreferences) {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

export default function Settings() {
  const { user, profile } = useAuth();

  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Password
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Preferences
  const [prefs, setPrefs] = useState<AppPreferences>(loadPreferences);
  const [cars, setCars] = useState<CarType[]>([]);
  const [prefsSaved, setPrefsSaved] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name);
    }
  }, [profile]);

  // Fetch cars for default car selection
  useEffect(() => {
    if (!user) return;

    async function fetchCars() {
      const { data } = await supabase
        .from('car_users')
        .select('car_id, cars(*)')
        .eq('user_id', user!.id);

      if (data) {
        const carList = data
          .map((cu: any) => cu.cars as CarType)
          .filter(Boolean);
        setCars(carList);
      }
    }

    fetchCars();
  }, [user]);

  const handleSaveProfile = async () => {
    if (!user) return;
    setError(null);
    setSaving(true);
    setSaved(false);

    try {
      const { error: err } = await supabase
        .from('user_profiles')
        .update({ display_name: displayName.trim() })
        .eq('id', user.id);

      if (err) throw err;
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Chyba při ukládání');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    setPasswordError(null);
    setPasswordSaved(false);

    if (newPassword.length < 8) {
      setPasswordError('Heslo musí mít alespoň 8 znaků');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Hesla se neshodují');
      return;
    }

    setPasswordSaving(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      setNewPassword('');
      setConfirmPassword('');
      setPasswordSaved(true);
      setTimeout(() => setPasswordSaved(false), 3000);
    } catch (err: any) {
      setPasswordError(err.message || 'Chyba při změně hesla');
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleSavePreferences = () => {
    savePreferences(prefs);
    setPrefsSaved(true);
    setTimeout(() => setPrefsSaved(false), 3000);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
        <SettingsIcon className="w-6 h-6 text-gray-600" />
        {t.settings.title}
      </h1>

      {/* Profile Section */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <h2 className="text-sm font-semibold text-gray-700">Profil</h2>

        {/* Display Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t.settings.displayName}
          </label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border border-gray-300 pl-10 pr-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Email (read-only) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            E-mail
          </label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full rounded-lg border border-gray-200 pl-10 pr-3 py-2.5 text-sm bg-gray-50 text-gray-500 cursor-not-allowed"
            />
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <button
          onClick={handleSaveProfile}
          disabled={saving}
          className={cn(
            'flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors',
            saved
              ? 'bg-green-600 text-white'
              : 'bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50'
          )}
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : saved ? (
            <Check className="w-4 h-4" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          {saved ? 'Uloženo' : t.app.save}
        </button>
      </div>

      {/* Change Password Section */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <h2 className="text-sm font-semibold text-gray-700">Změna hesla</h2>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Nové heslo
          </label>
          <div className="relative">
            <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              placeholder="Min. 8 znaků"
              className="w-full rounded-lg border border-gray-300 pl-10 pr-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Potvrdit heslo
          </label>
          <div className="relative">
            <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Znovu zadejte heslo"
              className="w-full rounded-lg border border-gray-300 pl-10 pr-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {passwordError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
            {passwordError}
          </div>
        )}

        <button
          onClick={handleChangePassword}
          disabled={passwordSaving || !newPassword}
          className={cn(
            'flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors',
            passwordSaved
              ? 'bg-green-600 text-white'
              : 'bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50'
          )}
        >
          {passwordSaving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : passwordSaved ? (
            <Check className="w-4 h-4" />
          ) : (
            <Key className="w-4 h-4" />
          )}
          {passwordSaved ? 'Heslo změněno' : 'Změnit heslo'}
        </button>
      </div>

      {/* App Preferences */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <h2 className="text-sm font-semibold text-gray-700">
          Předvolby aplikace
        </h2>

        {/* Default Car */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Výchozí vozidlo
          </label>
          <div className="relative">
            <Car className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              value={prefs.defaultCarId || ''}
              onChange={(e) =>
                setPrefs({ ...prefs, defaultCarId: e.target.value || null })
              }
              className="w-full rounded-lg border border-gray-300 pl-10 pr-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none"
            >
              <option value="">Žádné (vybrat ručně)</option>
              {cars.map((car) => (
                <option key={car.id} value={car.id}>
                  {car.name}
                  {car.license_plate ? ` (${car.license_plate})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Theme */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t.settings.theme}
          </label>
          <div className="relative">
            <Palette className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              value={prefs.theme}
              disabled
              className="w-full rounded-lg border border-gray-200 pl-10 pr-3 py-2.5 text-sm bg-gray-50 text-gray-500 cursor-not-allowed appearance-none"
            >
              <option value="light">Světlý</option>
            </select>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Tmavý motiv bude dostupný v budoucí verzi
          </p>
        </div>

        <button
          onClick={handleSavePreferences}
          className={cn(
            'flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors',
            prefsSaved
              ? 'bg-green-600 text-white'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          )}
        >
          {prefsSaved ? (
            <Check className="w-4 h-4" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          {prefsSaved ? 'Uloženo' : t.settings.saveSettings}
        </button>
      </div>
    </div>
  );
}
