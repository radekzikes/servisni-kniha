import React, { useState, useEffect } from 'react';
import {
  X,
  UserPlus,
  Trash2,
  Loader2,
  Users,
  Shield,
  ChevronDown,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../auth/AuthContext';
import t from '../i18n/cs';
import type { Car, CarUser, UserProfile } from '../types';
import { cn } from '../lib/utils';

interface CarShareDialogProps {
  car: Car;
  isOpen: boolean;
  onClose: () => void;
}

const roleBadge: Record<string, { label: string; color: string }> = {
  owner: { label: 'Vlastník', color: 'bg-blue-100 text-blue-700' },
  editor: { label: 'Editor', color: 'bg-green-100 text-green-700' },
  viewer: { label: 'Prohlížeč', color: 'bg-gray-100 text-gray-600' },
};

export default function CarShareDialog({ car, isOpen, onClose }: CarShareDialogProps) {
  const { user } = useAuth();

  const [carUsers, setCarUsers] = useState<CarUser[]>([]);
  const [allProfiles, setAllProfiles] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Add user form
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [selectedRole, setSelectedRole] = useState<'editor' | 'viewer'>('viewer');
  const [addError, setAddError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    fetchData();
  }, [isOpen, car.id]);

  const fetchData = async () => {
    setLoading(true);

    const [usersRes, profilesRes] = await Promise.all([
      supabase
        .from('car_users')
        .select('*, user_profile:user_profiles(*)')
        .eq('car_id', car.id),
      supabase.from('user_profiles').select('*').order('display_name'),
    ]);

    if (usersRes.data) {
      setCarUsers(usersRes.data as CarUser[]);
    }

    if (profilesRes.data) {
      setAllProfiles(profilesRes.data as UserProfile[]);
    }

    setLoading(false);
  };

  // Filter out users already added
  const existingUserIds = new Set(carUsers.map((cu) => cu.user_id));
  const availableProfiles = allProfiles.filter(
    (p) =>
      !existingUserIds.has(p.id) &&
      p.display_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddUser = async () => {
    if (!selectedUserId) {
      setAddError('Vyberte uživatele.');
      return;
    }

    setAddError(null);
    setSaving(true);

    try {
      const { error } = await supabase.from('car_users').insert({
        car_id: car.id,
        user_id: selectedUserId,
        role: selectedRole,
      });

      if (error) throw error;

      setSelectedUserId('');
      setSearchQuery('');
      await fetchData();
    } catch (err: any) {
      setAddError(err.message || 'Nepodařilo se přidat uživatele.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangeRole = async (userId: string, newRole: 'editor' | 'viewer') => {
    try {
      await supabase
        .from('car_users')
        .update({ role: newRole })
        .eq('car_id', car.id)
        .eq('user_id', userId);

      setCarUsers((prev) =>
        prev.map((cu) =>
          cu.user_id === userId ? { ...cu, role: newRole } : cu
        )
      );
    } catch (err) {
      console.error('Role change error:', err);
    }
  };

  const handleRemoveUser = async (userId: string) => {
    try {
      await supabase
        .from('car_users')
        .delete()
        .eq('car_id', car.id)
        .eq('user_id', userId);

      setCarUsers((prev) => prev.filter((cu) => cu.user_id !== userId));
    } catch (err) {
      console.error('Remove user error:', err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Overlay */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      {/* Dialog */}
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-bold text-gray-900">Sdílení auta</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
            </div>
          ) : (
            <>
              {/* Current Users */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3">
                  Uživatelé ({carUsers.length})
                </h3>

                <div className="space-y-2">
                  {carUsers.map((cu) => {
                    const profile = cu.user_profile;
                    const isCurrentUser = cu.user_id === user?.id;
                    const isOwner = cu.role === 'owner';

                    return (
                      <div
                        key={cu.user_id}
                        className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl"
                      >
                        {/* Avatar */}
                        <div className="w-9 h-9 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-bold shrink-0">
                          {profile?.display_name?.charAt(0).toUpperCase() || '?'}
                        </div>

                        {/* Name */}
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-900 truncate">
                            {profile?.display_name || 'Neznámý'}
                            {isCurrentUser && (
                              <span className="text-xs text-gray-400 ml-1">(vy)</span>
                            )}
                          </div>
                        </div>

                        {/* Role */}
                        {isOwner ? (
                          <span
                            className={`text-xs font-medium px-2 py-1 rounded-full ${roleBadge.owner.color}`}
                          >
                            {roleBadge.owner.label}
                          </span>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <select
                              value={cu.role}
                              onChange={(e) =>
                                handleChangeRole(
                                  cu.user_id,
                                  e.target.value as 'editor' | 'viewer'
                                )
                              }
                              className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-white focus:ring-1 focus:ring-blue-500 outline-none"
                            >
                              <option value="editor">Editor</option>
                              <option value="viewer">Prohlížeč</option>
                            </select>

                            {!isCurrentUser && (
                              <button
                                onClick={() => handleRemoveUser(cu.user_id)}
                                className="p-1 text-red-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                title="Odebrat"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Add User */}
              <div className="border-t border-gray-100 pt-4">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">
                  <UserPlus className="w-4 h-4 inline-block mr-1 -mt-0.5" />
                  Přidat uživatele
                </h3>

                {addError && (
                  <div className="mb-3 p-2 bg-red-50 border border-red-200 text-red-600 text-xs rounded-lg">
                    {addError}
                  </div>
                )}

                {/* Search / Select */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Jméno uživatele
                    </label>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setSelectedUserId('');
                      }}
                      placeholder="Hledat uživatele..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />

                    {/* Search results dropdown */}
                    {searchQuery && availableProfiles.length > 0 && !selectedUserId && (
                      <div className="mt-1 bg-white border border-gray-200 rounded-lg shadow-sm max-h-40 overflow-y-auto">
                        {availableProfiles.slice(0, 10).map((profile) => (
                          <button
                            key={profile.id}
                            onClick={() => {
                              setSelectedUserId(profile.id);
                              setSearchQuery(profile.display_name);
                            }}
                            className="w-full px-3 py-2 text-sm text-left hover:bg-gray-50 flex items-center gap-2"
                          >
                            <div className="w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center text-xs font-bold text-gray-600">
                              {profile.display_name.charAt(0).toUpperCase()}
                            </div>
                            <span>{profile.display_name}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {searchQuery && availableProfiles.length === 0 && !selectedUserId && (
                      <p className="mt-1 text-xs text-gray-400">Žádný uživatel nenalezen.</p>
                    )}
                  </div>

                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Role
                      </label>
                      <select
                        value={selectedRole}
                        onChange={(e) => setSelectedRole(e.target.value as 'editor' | 'viewer')}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                      >
                        <option value="editor">Editor</option>
                        <option value="viewer">Prohlížeč</option>
                      </select>
                    </div>

                    <button
                      onClick={handleAddUser}
                      disabled={!selectedUserId || saving}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {saving ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <UserPlus className="w-4 h-4" />
                      )}
                      Přidat
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
