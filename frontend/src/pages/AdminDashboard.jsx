import React, { useState, useEffect } from 'react';
import { api } from '../services/api.js';
import { formatISTDate, formatISTTime, getStatusBadge, calculateWorkingHours } from '../utils/dates.js';
import { SecureImage } from '../components/SecureImage.jsx';
import {
  Users,
  UserCheck,
  UserX,
  Clock,
  CheckCircle2,
  Calendar,
  Eye,
  FileBarChart,
  UserPlus,
  RefreshCw,
  Camera,
  X,
} from 'lucide-react';
import { Link } from 'react-router';

export function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [todayAttendance, setTodayAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  // Photo viewer modal
  const [viewPhoto, setViewPhoto] = useState(null); // { id, type, name, time }

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const istToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
      const [statsRes, attRes] = await Promise.all([
        api.get('/attendance/stats/today'),
        api.get('/attendance/all', { params: { date: istToday } }),
      ]);
      setStats(statsRes.stats);
      setTodayAttendance(attRes.records || []);
    } catch (err) {
      console.error('Failed to load admin dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Banner */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#0B1B36] text-amber-300">
              Admin Portal
            </span>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Movie Makers Overview
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1B36] tracking-tight">
            Administrator Dashboard
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Real-time branch attendance monitoring, employee statistics, and webcam verification records.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadDashboard}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <Link
            to="/admin/reports"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B1B36] hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-md shadow-slate-900/10 transition-colors"
          >
            <FileBarChart className="w-4 h-4 text-amber-400" />
            <span>Generate Reports</span>
          </Link>
        </div>
      </div>

      {/* 5 Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Employees */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Total Employees
            </span>
            <span className="text-2xl font-black text-[#0B1B36] font-mono-nums">
              {stats?.totalEmployees ?? 0}
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
            <Users className="w-5 h-5" />
          </div>
        </div>

        {/* Present Today */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 block mb-1">
              Present Today
            </span>
            <span className="text-2xl font-black text-emerald-700 font-mono-nums">
              {stats?.presentToday ?? 0}
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        {/* Absent Today */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600 block mb-1">
              Absent Today
            </span>
            <span className="text-2xl font-black text-rose-700 font-mono-nums">
              {stats?.absentToday ?? 0}
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-rose-100 flex items-center justify-center text-rose-700">
            <UserX className="w-5 h-5" />
          </div>
        </div>

        {/* Checked Out */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 block mb-1">
              Checked Out
            </span>
            <span className="text-2xl font-black text-blue-700 font-mono-nums">
              {stats?.checkedOutToday ?? 0}
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-100 flex items-center justify-center text-blue-700">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Incomplete */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 block mb-1">
              Incomplete
            </span>
            <span className="text-2xl font-black text-amber-700 font-mono-nums">
              {stats?.incompleteToday ?? 0}
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Daily Attendance Overview Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-base text-slate-900">
              Today's Live Attendance Feed
            </h3>
            <p className="text-xs text-slate-500">
              {formatISTDate(new Date())} • Connected USB Webcam Captures
            </p>
          </div>
          <Link
            to="/admin/employees"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            <span>Manage Branch Employees</span>
          </Link>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-500">
            <div className="w-8 h-8 border-3 border-slate-300 border-t-[#0B1B36] rounded-full animate-spin mx-auto mb-3" />
            <span className="text-sm font-semibold">Loading daily records...</span>
          </div>
        ) : todayAttendance.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Calendar className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <h4 className="font-bold text-slate-700 mb-1">No attendance marked yet today</h4>
            <p className="text-xs text-slate-500">
              Employees will appear here in real-time as they mark check-in on the desktop terminal.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-6">Employee ID</th>
                  <th className="py-3.5 px-6">Employee Name</th>
                  <th className="py-3.5 px-6">Check-In Time</th>
                  <th className="py-3.5 px-6">Check-Out Time</th>
                  <th className="py-3.5 px-6">Working Hours</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6">Webcam Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {todayAttendance.map((rec) => {
                  const badge = getStatusBadge(rec.status);
                  return (
                    <tr key={rec.id || rec.employee_id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-6 font-bold text-[#0B1B36] whitespace-nowrap">
                        {rec.employee_id}
                      </td>
                      <td className="py-4 px-6 font-semibold text-slate-900 whitespace-nowrap">
                        {rec.employee_name || '-'}
                      </td>
                      <td className="py-4 px-6 text-slate-700 font-mono-nums whitespace-nowrap">
                        {rec.check_in_timestamp
                          ? formatISTTime(rec.check_in_timestamp)
                          : rec.check_in
                          ? formatISTTime(rec.check_in)
                          : '-'}
                      </td>
                      <td className="py-4 px-6 text-slate-700 font-mono-nums whitespace-nowrap">
                        {rec.check_out_timestamp
                          ? formatISTTime(rec.check_out_timestamp)
                          : rec.check_out
                          ? formatISTTime(rec.check_out)
                          : '-'}
                      </td>
                      <td className="py-4 px-6 text-slate-600 font-mono-nums whitespace-nowrap">
                        {calculateWorkingHours(rec)}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${badge.color}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {rec.check_in_photo_reference && (
                            <button
                              type="button"
                              onClick={() =>
                                setViewPhoto({
                                  id: rec.id,
                                  type: 'check-in',
                                  name: rec.employee_name,
                                  time: rec.check_in_timestamp || rec.check_in,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold transition-colors cursor-pointer"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              <span>Check-In Photo</span>
                            </button>
                          )}
                          {rec.check_out_photo_reference && (
                            <button
                              type="button"
                              onClick={() =>
                                setViewPhoto({
                                  id: rec.id,
                                  type: 'check-out',
                                  name: rec.employee_name,
                                  time: rec.check_out_timestamp || rec.check_out,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 text-xs font-bold transition-colors cursor-pointer"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              <span>Check-Out Photo</span>
                            </button>
                          )}
                          {!rec.check_in_photo_reference && !rec.check_out_photo_reference && (
                            <span className="text-xs text-slate-400 italic">No photo attached</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Attendance Photo Viewer Modal */}
      {viewPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200 animate-in zoom-in-95">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h4 className="font-bold text-sm">
                  {viewPhoto.type === 'check-in' ? 'Check-In Verification Photo' : 'Check-Out Verification Photo'}
                </h4>
                <p className="text-xs text-slate-400">
                  {viewPhoto.name} • {viewPhoto.time ? formatISTTime(viewPhoto.time) : ''}
                </p>
              </div>
              <button
                onClick={() => setViewPhoto(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 flex flex-col items-center">
              <div className="w-full aspect-4/3 bg-slate-950 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center shadow-inner">
                <SecureImage
                  src={`/attendance/${viewPhoto.id}/photo/${viewPhoto.type}`}
                  alt="Webcam attendance capture"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded-xl w-full text-center text-xs text-slate-600">
                <span>Secure binary stream directly from TDL Google Drive repository.</span>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-100 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setViewPhoto(null)}
                className="px-4 py-2 bg-slate-800 text-white text-xs font-bold rounded-lg hover:bg-slate-900"
              >
                Close Viewer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
