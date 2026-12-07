import React, { useState, useRef } from 'react';
import { Avatar } from '../components/Avatar.jsx';
import { CameraModal } from '../components/CameraModal.jsx';
import { api } from '../services/api.js';
import { Camera, Upload, Check, AlertCircle, RefreshCw } from 'lucide-react';

export function ProfileSections({ employee, onPhotoUpdated }) {
  const fileInputRef = useRef(null);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'error', message: 'Please upload an image file (JPEG, PNG, or WebP).' });
      return;
    }

    setUploading(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append('photo', file);

      const res = await api.post(`/employees/${employee.employee_id}/photo`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setFeedback({ type: 'success', message: 'Profile photograph updated successfully in Google Drive!' });
      if (onPhotoUpdated) onPhotoUpdated(res.photo_drive_file_id);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to upload photo.' });
    } finally {
      setUploading(false);
    }
  };

  const handleCameraCaptureConfirm = async (photoBlob) => {
    setUploading(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append('photo', photoBlob, `profile_${employee.employee_id}.jpg`);

      const res = await api.post(`/employees/${employee.employee_id}/photo`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setFeedback({ type: 'success', message: 'Profile photograph captured and uploaded successfully!' });
      if (onPhotoUpdated) onPhotoUpdated(res.photo_drive_file_id);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to upload captured photo.' });
      throw err;
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
      {/* Feedback Alert */}
      {feedback && (
        <div
          className={`p-4 rounded-xl border flex items-center gap-3 text-sm font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <Check className="w-5 h-5 text-emerald-600" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Top Header Card with Avatar */}
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 pb-6 border-b border-slate-100">
        <div className="relative group">
          <Avatar
            name={employee.name}
            employeeId={employee.employee_id}
            photoDriveId={employee.photo_drive_file_id}
            size="2xl"
            className="ring-4 ring-slate-100 shadow-lg"
          />
          {uploading && (
            <div className="absolute inset-0 bg-slate-900/60 rounded-full flex items-center justify-center text-white">
              <RefreshCw className="w-8 h-8 animate-spin" />
            </div>
          )}
        </div>

        <div className="flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#0B1B36] text-amber-300">
              {employee.employee_id}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
              Movie Makers
            </span>
          </div>

          <h2 className="text-2xl font-extrabold text-slate-900">{employee.name}</h2>
          <p className="text-sm text-slate-500 font-medium">{employee.email}</p>

          {/* Photo Actions */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mt-4">
            <input
              type="file"
              ref={fileInputRef}
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={handleFileUpload}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Photo</span>
            </button>

            <button
              type="button"
              onClick={() => setCameraModalOpen(true)}
              disabled={uploading}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B1B36] hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4 text-amber-400" />
              <span>Capture from Webcam</span>
            </button>
          </div>
        </div>
      </div>

      {/* Employee Details Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
            Official Role
          </span>
          <span className="text-sm font-bold text-slate-800 capitalize">
            {employee.role || 'Employee'}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
            Account Status
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {employee.account_status || 'Active'}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
            Branch Location
          </span>
          <span className="text-sm font-bold text-slate-800">
            {employee.branch || 'Movie Makers - Desktop Terminal'}
          </span>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
            Company
          </span>
          <span className="text-sm font-bold text-slate-800">
            TDL Group of Companies
          </span>
        </div>
      </div>

      {/* Webcam Capture Modal */}
      <CameraModal
        isOpen={cameraModalOpen}
        onClose={() => setCameraModalOpen(false)}
        onConfirm={handleCameraCaptureConfirm}
        type="check-in"
        loading={uploading}
      />
    </div>
  );
}
