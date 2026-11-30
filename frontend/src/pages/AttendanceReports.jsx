import React, { useState, useEffect } from 'react';
import { api } from '../services/api.js';
import { formatISTDate, formatISTTime, getStatusBadge } from '../utils/dates.js';
import { SecureImage } from '../components/SecureImage.jsx';
import {
  FileBarChart,
  Download,
  Filter,
  Calendar,
  Camera,
  CheckCircle,
  AlertCircle,
  Edit,
  X,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';

export function AttendanceReports() {
  const [reportData, setReportData] = useState([]);
  const [summary, setSummary] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  // Filters
  const [filterType, setFilterType] = useState('all'); // 'daily', 'weekly', 'monthly', 'custom', 'all'
  const [selectedDate, setSelectedDate] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  // Modals
  const [viewPhoto, setViewPhoto] = useState(null);
  const [correctModal, setCorrectModal] = useState(null);
  const [correctionData, setCorrectionData] = useState({
    status: 'present',
    check_in: '',
    check_out: '',
    remarks: '',
    reason: '',
  });

  // Load employee list for dropdown
  useEffect(() => {
    api.get('/employees').then((res) => {
      setEmployees(res.employees || []);
    }).catch(console.error);
  }, []);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedEmployee) params.employee_id = selectedEmployee;
      if (selectedStatus) params.status = selectedStatus;

      if (filterType === 'daily' && selectedDate) {
        params.date = selectedDate;
      } else if (filterType === 'custom' || filterType === 'weekly' || filterType === 'monthly') {
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;
      }

      const res = await api.get('/reports/attendance', { params });
      setReportData(res.records || []);
      setSummary(res.summary);
    } catch (err) {
      console.error('Failed to load report data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [filterType, selectedDate, startDate, endDate, selectedEmployee, selectedStatus]);

  // Set quick date presets
  const handlePreset = (type) => {
    setFilterType(type);
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    if (type === 'daily') {
      setSelectedDate(todayStr);
    } else if (type === 'weekly') {
      const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      setStartDate(lastWeek.toISOString().slice(0, 10));
      setEndDate(todayStr);
    } else if (type === 'monthly') {
      const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      setStartDate(firstOfMonth.toISOString().slice(0, 10));
      setEndDate(todayStr);
    } else if (type === 'all') {
      setSelectedDate('');
      setStartDate('');
      setEndDate('');
    }
  };

  // Download Excel
  const handleExportExcel = async () => {
    setDownloading(true);
    try {
      const params = new URLSearchParams();
      if (selectedEmployee) params.append('employee_id', selectedEmployee);
      if (selectedStatus) params.append('status', selectedStatus);
      if (filterType === 'daily' && selectedDate) params.append('date', selectedDate);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const response = await fetch(`/api/reports/export/excel?${params.toString()}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('tdl_token')}` },
      });
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `TDL_Attendance_Report_${selectedEmployee || 'All'}_${Date.now()}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert('Failed to download Excel report: ' + err.message);
    } finally {
      setDownloading(false);
    }
  };

  // Download PDF
  const handleExportPDF = async () => {
    setDownloading(true);
    try {
      const params = new URLSearchParams();
      if (selectedEmployee) params.append('employee_id', selectedEmployee);
      if (selectedStatus) params.append('status', selectedStatus);
      if (filterType === 'daily' && selectedDate) params.append('date', selectedDate);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const response = await fetch(`/api/reports/export/pdf?${params.toString()}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('tdl_token')}` },
      });
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `TDL_Attendance_Report_${selectedEmployee || 'All'}_${Date.now()}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert('Failed to download PDF report: ' + err.message);
    } finally {
      setDownloading(false);
    }
  };

  const handleCorrectSubmit = async (e) => {
    e.preventDefault();
    if (!correctModal) return;
    try {
      await api.put(`/attendance/${correctModal.id}/correct`, correctionData);
      setCorrectModal(null);
      fetchReports();
    } catch (err) {
      alert('Failed to correct record: ' + err.message);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Banner & Export Actions */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1B36] tracking-tight">
            Attendance Reports & Exports
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Filter branch records by custom date ranges or individual employee, and export formatted Excel & PDF files.
          </p>
        </div>

        {/* Export Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportExcel}
            disabled={downloading}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
            <span>Download Excel (.xlsx)</span>
          </button>

          <button
            onClick={handleExportPDF}
            disabled={downloading}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0B1B36] hover:bg-slate-900 text-white rounded-xl text-xs font-bold shadow-md shadow-slate-900/15 transition-all cursor-pointer"
          >
            <FileText className="w-4 h-4 text-amber-400" />
            <span>Download PDF</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-4">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-2 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5" /> Date Preset:
          </span>
          {['all', 'daily', 'weekly', 'monthly', 'custom'].map((t) => (
            <button
              key={t}
              onClick={() => handlePreset(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors ${
                filterType === t
                  ? 'bg-[#0B1B36] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t === 'all' ? 'All Time' : t}
            </button>
          ))}
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filterType === 'daily' ? (
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Select Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
              />
            </div>
          ) : filterType !== 'all' ? (
            <>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                />
              </div>
            </>
          ) : null}

          {/* Employee Dropdown */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Employee</label>
            <select
              value={selectedEmployee}
              onChange={(e) => setSelectedEmployee(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
            >
              <option value="">All Employees</option>
              {employees.map((emp) => (
                <option key={emp.employee_id} value={emp.employee_id}>
                  {emp.employee_id} - {emp.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status Dropdown */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
            >
              <option value="">All Statuses</option>
              <option value="present">Present / Checked Out</option>
              <option value="incomplete">Incomplete</option>
              <option value="absent">Absent</option>
            </select>
          </div>
        </div>
      </div>

      {/* Summary Chips */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">Records Found</span>
            <span className="text-xl font-black text-slate-900 font-mono-nums">{summary.totalRecords}</span>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 block mb-0.5">Present</span>
            <span className="text-xl font-black text-emerald-700 font-mono-nums">{summary.totalPresent}</span>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 block mb-0.5">Incomplete</span>
            <span className="text-xl font-black text-amber-700 font-mono-nums">{summary.totalIncomplete}</span>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600 block mb-0.5">Absent</span>
            <span className="text-xl font-black text-rose-700 font-mono-nums">{summary.totalAbsent}</span>
          </div>
        </div>
      )}

      {/* Attendance Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">
            <div className="w-8 h-8 border-3 border-slate-300 border-t-[#0B1B36] rounded-full animate-spin mx-auto mb-3" />
            <span className="text-sm font-semibold">Generating attendance report table...</span>
          </div>
        ) : reportData.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Calendar className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <h4 className="font-bold text-slate-700 mb-1">No attendance records found</h4>
            <p className="text-xs text-slate-500">Try adjusting your filters or date selection.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-6">Employee ID</th>
                  <th className="py-3.5 px-6">Employee Name</th>
                  <th className="py-3.5 px-6">Date</th>
                  <th className="py-3.5 px-6">Check-In</th>
                  <th className="py-3.5 px-6">Check-Out</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {reportData.map((rec) => {
                  const badge = getStatusBadge(rec.status);
                  return (
                    <tr key={rec.id || `${rec.employee_id}-${rec.attendance_date}`} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-6 font-bold text-[#0B1B36] whitespace-nowrap">
                        {rec.employee_id}
                      </td>
                      <td className="py-4 px-6 font-semibold text-slate-900 whitespace-nowrap">
                        {rec.employee_name || '-'}
                      </td>
                      <td className="py-4 px-6 text-slate-700 whitespace-nowrap">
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
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${badge.color}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                          {badge.label}
                        </span>
                        {rec.is_corrected && (
                          <span className="ml-2 text-[10px] text-amber-700 font-bold bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                            Corrected
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          {/* Photo button */}
                          {(rec.check_in_photo_reference || rec.check_out_photo_reference) && (
                            <button
                              type="button"
                              onClick={() =>
                                setViewPhoto({
                                  id: rec.id,
                                  type: rec.check_out_photo_reference ? 'check-out' : 'check-in',
                                  name: rec.employee_name,
                                  date: rec.attendance_date,
                                })
                              }
                              title="View Attendance Photograph"
                              className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Camera className="w-4 h-4" />
                            </button>
                          )}

                          {/* Correct button */}
                          <button
                            type="button"
                            onClick={() => {
                              setCorrectModal(rec);
                              setCorrectionData({
                                status: rec.status,
                                check_in: rec.check_in || '',
                                check_out: rec.check_out || '',
                                remarks: rec.remarks || '',
                                reason: '',
                              });
                            }}
                            title="Correct Attendance Record"
                            className="p-1.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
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
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h4 className="font-bold text-sm">Attendance Photo Verification</h4>
                <p className="text-xs text-slate-400">{viewPhoto.name} • {formatISTDate(viewPhoto.date)}</p>
              </div>
              <button onClick={() => setViewPhoto(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 flex flex-col items-center">
              <div className="w-full aspect-4/3 bg-slate-950 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center">
                <SecureImage
                  src={`/attendance/${viewPhoto.id}/photo/${viewPhoto.type}`}
                  alt="Webcam capture"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setViewPhoto(null)}
                className="px-4 py-2 bg-slate-800 text-white text-xs font-bold rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Correct Record Modal */}
      {correctModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-bold text-lg text-slate-900">
                Correct Record: {correctModal.employee_id}
              </h3>
              <button onClick={() => setCorrectModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCorrectSubmit} className="space-y-4 pt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Status</label>
                <select
                  value={correctionData.status}
                  onChange={(e) => setCorrectionData({ ...correctionData, status: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                >
                  <option value="present">Present</option>
                  <option value="checked_out">Checked Out</option>
                  <option value="incomplete">Incomplete</option>
                  <option value="absent">Absent</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Check-In Time</label>
                <input
                  type="text"
                  placeholder="e.g. 09:30:00"
                  value={correctionData.check_in}
                  onChange={(e) => setCorrectionData({ ...correctionData, check_in: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Check-Out Time</label>
                <input
                  type="text"
                  placeholder="e.g. 18:30:00"
                  value={correctionData.check_out}
                  onChange={(e) => setCorrectionData({ ...correctionData, check_out: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Remarks</label>
                <input
                  type="text"
                  placeholder="e.g. Client visit correction"
                  value={correctionData.remarks}
                  onChange={(e) => setCorrectionData({ ...correctionData, remarks: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Audit Reason *</label>
                <input
                  type="text"
                  required
                  placeholder="Mandatory administrative reason"
                  value={correctionData.reason}
                  onChange={(e) => setCorrectionData({ ...correctionData, reason: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setCorrectModal(null)}
                  className="px-4 py-2 text-sm text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0B1B36] text-white text-sm font-bold rounded-xl"
                >
                  Save Correction
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
