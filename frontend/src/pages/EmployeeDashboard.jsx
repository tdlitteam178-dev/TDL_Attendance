import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import { api } from '../services/api.js';
import { Avatar } from '../components/Avatar.jsx';
import { CameraModal } from '../components/CameraModal.jsx';
import { formatISTDate, formatISTTime, getStatusBadge } from '../utils/dates.js';
import {
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  LogIn,
  LogOut,
  Sparkles,
  History,
  TrendingUp,
  RefreshCw,
} from 'lucide-react';
import { Link } from 'react-router';

export function EmployeeDashboard() {
  const { user } = useAuth();

  const [currentTime, setCurrentTime] = useState('');
  const [currentDate, setCurrentDate] = useState('');
  const [todayData, setTodayData] = useState(null);
  const [summaryData, setSummaryData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Webcam modal state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraType, setCameraType] = useState('check-in'); // 'check-in' or 'check-out'
  const [marking, setMarking] = useState(false);

  // Live Digital Clock
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(
        new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        }).format(now)
      );
      setCurrentDate(
        new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          weekday: 'long',
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        }).format(now)
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch today's status & monthly summary
  const loadDashboardData = async () => {
    try {
      const [todayRes, historyRes] = await Promise.all([
        api.get('/attendance/today'),
        api.get('/attendance/history'),
      ]);
      setTodayData(todayRes);
      setSummaryData(historyRes.summary);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const openCheckIn = () => {
    setCameraType('check-in');
    setCameraOpen(true);
  };

  const openCheckOut = () => {
    setCameraType('check-out');
    setCameraOpen(true);
  };

  const handleAttendanceConfirm = async (photoBlob) => {
    setMarking(true);
    try {
      const formData = new FormData();
      formData.append('photo', photoBlob, `attendance_${cameraType}.jpg`);

      const endpoint = cameraType === 'check-in' ? '/attendance/check-in' : '/attendance/check-out';
      const res = await api.post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setToast({
        type: 'success',
        message: cameraType === 'check-in' ? 'Check-In Successfully Recorded!' : 'Check-Out Successfully Recorded!',
      });

      await loadDashboardData();
    } catch (err) {
      setToast({
        type: 'error',
        message: err.message || 'Failed to submit attendance photo.',
      });
      throw err;
    } finally {
      setMarking(false);
    }
  };

  const badge = getStatusBadge(todayData?.status);
  const hasIn = todayData?.hasCheckedIn;
  const hasOut = todayData?.hasCheckedOut;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 shadow-md animate-in slide-in-from-top-4 ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-3">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <span className="font-semibold text-sm">{toast.message}</span>
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-xs font-bold uppercase tracking-wider px-2 py-1 hover:bg-black/5 rounded-lg"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Hero Welcome Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-blue-100/40 via-amber-100/20 to-transparent rounded-full -mr-20 -mt-20 pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          {/* Employee Info */}
          <div className="flex items-center gap-5">
            <Avatar
              name={user?.name}
              employeeId={user?.employee_id}
              photoDriveId={user?.photo_drive_file_id}
              size="xl"
              className="ring-4 ring-slate-100 shadow-md"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#0B1B36] text-amber-300">
                  {user?.employee_id}
                </span>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Movie Makers
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1B36] mt-1">
                {user?.name}
              </h1>
              <p className="text-sm text-slate-500 font-medium">
                {user?.email || 'TDL Group Employee'}
              </p>
            </div>
          </div>

          {/* Live Date & Digital Clock Card */}
          <div className="bg-slate-900 text-white px-6 py-4 rounded-2xl shadow-lg border border-slate-800 flex flex-col items-start md:items-end">
            <div className="flex items-center gap-2 text-slate-400 text-xs font-medium uppercase tracking-widest mb-1">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>{currentDate || 'Today'}</span>
            </div>
            <div className="flex items-center gap-2 text-2xl sm:text-3xl font-black font-mono-nums tracking-tight text-white">
              <Clock className="w-6 h-6 text-blue-400 animate-pulse" />
              <span>{currentTime || '--:--:--'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Attendance Action Center */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Attendance Status */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Today's Attendance Status
              </span>
              <button
                onClick={loadDashboardData}
                title="Refresh Status"
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl border mb-4 bg-slate-50/50 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-500 block mb-1 font-medium">Current Status</span>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${badge.color}`}>
                  <span className={`w-2 h-2 rounded-full ${badge.dot}`} />
                  {badge.label}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Check-In Time
                </span>
                <span className="text-sm font-bold text-slate-800 font-mono-nums block">
                  {todayData?.check_in_time ? formatISTTime(todayData.check_in_time) : '--:-- --'}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Check-Out Time
                </span>
                <span className="text-sm font-bold text-slate-800 font-mono-nums block">
                  {todayData?.check_out_time ? formatISTTime(todayData.check_out_time) : '--:-- --'}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Server Timestamp Verification</span>
            <span className="font-semibold text-emerald-600 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> IST Synchronized
            </span>
          </div>
        </div>

        {/* Action 1: Mark Check-In */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-bl-full pointer-events-none -mr-4 -mt-4 transition-transform group-hover:scale-110" />

          <div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4 shadow-sm">
              <LogIn className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Mark Check-In</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Activate the attached desktop webcam and record your live photograph to log daily arrival.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100">
            {hasIn ? (
              <div className="w-full py-3 px-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-center font-bold text-sm flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Check-In Completed</span>
              </div>
            ) : (
              <button
                onClick={openCheckIn}
                className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-600/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>MARK CHECK-IN NOW</span>
              </button>
            )}
          </div>
        </div>

        {/* Action 2: Mark Check-Out */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-bl-full pointer-events-none -mr-4 -mt-4 transition-transform group-hover:scale-110" />

          <div>
            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center mb-4 shadow-sm">
              <LogOut className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Mark Check-Out</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Capture your departure photograph to mark your check-out. Check-out is permitted only after check-in.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100">
            {hasOut ? (
              <div className="w-full py-3 px-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-center font-bold text-sm flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-600" />
                <span>Checked Out Successfully</span>
              </div>
            ) : (
              <button
                onClick={openCheckOut}
                disabled={!hasIn}
                className="w-full py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md shadow-blue-600/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>MARK CHECK-OUT NOW</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Monthly Attendance Summary Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            <h3 className="font-extrabold text-lg text-slate-900">
              Personal Attendance Summary (This Month)
            </h3>
          </div>
          <Link
            to="/history"
            className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 transition-colors"
          >
            <span>View Full History</span>
            <History className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-emerald-50/60 border border-emerald-100 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xl shrink-0">
              {summaryData?.totalPresent ?? 0}
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-900 block">
                Total Present Days
              </span>
              <span className="text-xs text-emerald-700 font-medium">Fully completed check-ins</span>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-amber-50/60 border border-amber-100 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-xl shrink-0">
              {summaryData?.totalIncomplete ?? 0}
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-900 block">
                Incomplete Days
              </span>
              <span className="text-xs text-amber-700 font-medium">Check-out missed or pending</span>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-rose-50/60 border border-rose-100 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold text-xl shrink-0">
              {summaryData?.totalAbsent ?? 0}
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-rose-900 block">
                Absent Days
              </span>
              <span className="text-xs text-rose-700 font-medium">Unrecorded working days</span>
            </div>
          </div>
        </div>
      </div>

      {/* Camera Capture Modal */}
      <CameraModal
        isOpen={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onConfirm={handleAttendanceConfirm}
        type={cameraType}
        loading={marking}
      />
    </div>
  );
}
