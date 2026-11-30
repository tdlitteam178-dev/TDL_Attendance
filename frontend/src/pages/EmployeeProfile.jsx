import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import { api } from '../services/api.js';
import { ProfileSections } from './ProfileSections.jsx';
import { User, Shield } from 'lucide-react';

export function EmployeeProfile() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async () => {
    try {
      if (user?.employee_id) {
        const res = await api.get(`/employees/${user.employee_id}`);
        setProfile(res.employee);
      } else {
        setProfile(user);
      }
    } catch (err) {
      console.error('Failed to load profile:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [user]);

  const handlePhotoUpdated = (newFileId) => {
    refreshUser();
    fetchProfile();
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-500">
        <div className="w-8 h-8 border-3 border-slate-300 border-t-[#0B1B36] rounded-full animate-spin mx-auto mb-3" />
        <span className="text-sm font-semibold">Loading profile details...</span>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <h1 className="text-2xl font-extrabold text-[#0B1B36] tracking-tight">
          Employee Profile
        </h1>
        <p className="text-xs text-slate-500 font-medium mt-0.5">
          View your employee account details and manage your secure Google Drive profile photo.
        </p>
      </div>

      {profile && (
        <ProfileSections employee={profile} onPhotoUpdated={handlePhotoUpdated} />
      )}
    </div>
  );
}
