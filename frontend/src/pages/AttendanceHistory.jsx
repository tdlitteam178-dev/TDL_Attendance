import React, { useState, useEffect } from 'react';
import { api } from '../services/api.js';
import { formatISTDate, formatISTTime, getStatusBadge } from '../utils/dates.js';
import {
  Calendar,
  CheckCircle2,
  AlertCircle,
  Clock,
  Filter,
  FileText,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';

export function AttendanceHistory() {
  const [history, setHistory] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  // Month and Year selector
  const today = new Date();
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth() + 1);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await api.get('/attendance/history', {
        params: {
          year: selectedYear,
          month: selectedMonth,
        },
      });
      setHistory(res.records || []);
      setSummary(res.summary);
    } catch (err) {
      console.error('Failed to load attendance history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [selectedYear, selectedMonth]);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header and Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B1B36] tracking-tight">
            My Attendance History
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Review your verified daily arrival, departure, and monthly attendance records.
          </p>
        </div>

        {/* Month & Year Selectors */}
        <div className="flex items-center gap-2">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-[#0B1B36]"
          >
            {monthNames.map((m, idx) => (
              <option key={m} value={idx + 1}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-[#0B1B36]"
          >
            {[2025, 2026, 2027].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Monthly Summary Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Total Logged Days
            </span>
            <span className="text-2xl font-black text-[#0B1B36] font-mono-nums">
              {summary?.totalRecords ?? 0}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 block mb-1">
              Present Days
            </span>
            <span className="text-2xl font-black text-emerald-700 font-mono-nums">
              {summary?.totalPresent ?? 0}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 block mb-1">
              Incomplete Attendance
            </span>
            <span className="text-2xl font-black text-amber-700 font-mono-nums">
              {summary?.totalIncomplete ?? 0}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-600">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600 block mb-1">
              Absent Days
            </span>
            <span className="text-2xl font-black text-rose-700 font-mono-nums">
              {summary?.totalAbsent ?? 0}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center text-rose-600">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* History Data Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-base text-slate-900">
            Attendance Log • {monthNames[selectedMonth - 1]} {selectedYear}
          </h3>
          <span className="text-xs text-slate-500 font-medium">
            Showing {history.length} record{history.length === 1 ? '' : 's'}
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-500">
            <div className="w-8 h-8 border-3 border-slate-300 border-t-[#0B1B36] rounded-full animate-spin mx-auto mb-3" />
            <span className="text-sm font-semibold">Loading attendance history...</span>
          </div>
        ) : history.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <FileText className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <h4 className="font-bold text-slate-700 mb-1">No attendance records found</h4>
            <p className="text-xs text-slate-500">
              No check-in or check-out logs exist for {monthNames[selectedMonth - 1]} {selectedYear}.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-6">Date</th>
                  <th className="py-3.5 px-6">Check-In Time</th>
                  <th className="py-3.5 px-6">Check-Out Time</th>
                  <th className="py-3.5 px-6">Working Hours</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {history.map((rec) => {
                  const badge = getStatusBadge(rec.status);
                  return (
                    <tr key={rec.id || rec.attendance_date} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-6 font-semibold text-slate-900 whitespace-nowrap">
                        {formatISTDate(rec.attendance_date)}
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
                        {rec.working_hours ? `${rec.working_hours} hrs` : '-'}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${badge.color}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-xs text-slate-500">
                        {rec.remarks || '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
