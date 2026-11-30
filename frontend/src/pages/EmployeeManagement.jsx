import React, { useState, useEffect } from 'react';
import { api } from '../services/api.js';
import { Avatar } from '../components/Avatar.jsx';
import { CameraModal } from '../components/CameraModal.jsx';
import {
  Users,
  UserPlus,
  Edit2,
  KeyRound,
  Trash2,
  Upload,
  Camera,
  Check,
  AlertCircle,
  X,
  Shield,
  Search,
} from 'lucide-react';

export function EmployeeManagement() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [feedback, setFeedback] = useState(null);

  // Modals
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState(null); // employee object
  const [passwordModal, setPasswordModal] = useState(null); // employee object
  const [deleteConfirm, setDeleteConfirm] = useState(null); // employee object
  const [cameraModal, setCameraModal] = useState(null); // employee object

  // Form states
  const [formData, setFormData] = useState({
    employee_id: '',
    name: '',
    email: '',
    password: '',
    role: 'employee',
    account_status: 'active',
  });
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const res = await api.get('/employees');
      setEmployees(res.employees || []);
    } catch (err) {
      console.error('Failed to load employees:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      await api.post('/employees', formData);
      setFeedback({ type: 'success', message: `Employee "${formData.name}" created successfully!` });
      setCreateModal(false);
      setFormData({ employee_id: '', name: '', email: '', password: '', role: 'employee', account_status: 'active' });
      fetchEmployees();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to create employee.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      await api.put(`/employees/${editModal.employee_id}`, {
        name: editModal.name,
        email: editModal.email,
        role: editModal.role,
        account_status: editModal.account_status,
      });
      setFeedback({ type: 'success', message: `Employee "${editModal.name}" updated successfully!` });
      setEditModal(null);
      fetchEmployees();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to update employee.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      await api.put(`/employees/${passwordModal.employee_id}/password`, { password: newPassword });
      setFeedback({ type: 'success', message: `Password for ${passwordModal.employee_id} updated successfully!` });
      setPasswordModal(null);
      setNewPassword('');
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to reset password.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      await api.delete(`/employees/${deleteConfirm.employee_id}`);
      setFeedback({ type: 'success', message: `Employee ${deleteConfirm.employee_id} deleted successfully!` });
      setDeleteConfirm(null);
      fetchEmployees();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to delete employee.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusToggle = async (emp) => {
    const nextStatus = emp.account_status === 'active' ? 'inactive' : 'active';
    try {
      await api.put(`/employees/${emp.employee_id}`, { account_status: nextStatus });
      setFeedback({
        type: 'success',
        message: `Account status for ${emp.employee_id} set to ${nextStatus.toUpperCase()}`,
      });
      fetchEmployees();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to toggle status.' });
    }
  };

  const handlePhotoUploadFromFile = async (emp, file) => {
    if (!file) return;
    const body = new FormData();
    body.append('photo', file);
    try {
      await api.post(`/employees/${emp.employee_id}/photo`, body, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setFeedback({ type: 'success', message: `Profile photo for ${emp.employee_id} updated in Google Drive!` });
      fetchEmployees();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Photo upload failed.' });
    }
  };

  const handleWebcamPhotoConfirm = async (photoBlob) => {
    if (!cameraModal) return;
    const body = new FormData();
    body.append('photo', photoBlob, `profile_${cameraModal.employee_id}.jpg`);
    try {
      await api.post(`/employees/${cameraModal.employee_id}/photo`, body, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setFeedback({ type: 'success', message: `Webcam photo for ${cameraModal.employee_id} saved to Google Drive!` });
      setCameraModal(null);
      fetchEmployees();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Photo upload failed.' });
      throw err;
    }
  };

  const filteredEmployees = employees.filter((e) => {
    const term = searchTerm.toLowerCase();
    return (
      e.employee_id?.toLowerCase().includes(term) ||
      e.name?.toLowerCase().includes(term) ||
      e.email?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Feedback Alert */}
      {feedback && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between gap-3 text-sm font-semibold shadow-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? <Check className="w-5 h-5 text-emerald-600" /> : <AlertCircle className="w-5 h-5 text-rose-600" />}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-xs uppercase font-bold">Dismiss</button>
        </div>
      )}

      {/* Top Header Card */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1B36] tracking-tight">
            Employee Directory & Management
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Add, update credentials, upload profile photos to Google Drive, and manage branch accounts.
          </p>
        </div>

        <button
          onClick={() => setCreateModal(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B1B36] hover:bg-slate-900 text-white rounded-xl text-xs font-bold shadow-md shadow-slate-900/15 transition-all cursor-pointer"
        >
          <UserPlus className="w-4 h-4 text-amber-400" />
          <span>Add New Employee</span>
        </button>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
        <Search className="w-5 h-5 text-slate-400 ml-2" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search employees by ID, name, or email..."
          className="w-full text-sm font-medium bg-transparent focus:outline-hidden text-slate-800 placeholder-slate-400"
        />
      </div>

      {/* Employees Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">
            <div className="w-8 h-8 border-3 border-slate-300 border-t-[#0B1B36] rounded-full animate-spin mx-auto mb-3" />
            <span className="text-sm font-semibold">Loading employee directory...</span>
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Users className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <h4 className="font-bold text-slate-700 mb-1">No employees matched</h4>
            <p className="text-xs text-slate-500">Try modifying your search criteria or add a new employee.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-6">Photo</th>
                  <th className="py-3.5 px-6">Employee ID</th>
                  <th className="py-3.5 px-6">Name</th>
                  <th className="py-3.5 px-6">Email</th>
                  <th className="py-3.5 px-6">Role</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredEmployees.map((emp) => {
                  const isActive = emp.account_status === 'active';
                  return (
                    <tr key={emp.employee_id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-6 whitespace-nowrap">
                        <Avatar
                          name={emp.name}
                          employeeId={emp.employee_id}
                          photoDriveId={emp.photo_drive_file_id}
                          size="md"
                        />
                      </td>
                      <td className="py-3.5 px-6 font-bold text-[#0B1B36] whitespace-nowrap">
                        {emp.employee_id}
                      </td>
                      <td className="py-3.5 px-6 font-semibold text-slate-900 whitespace-nowrap">
                        {emp.name}
                      </td>
                      <td className="py-3.5 px-6 text-slate-600 whitespace-nowrap">
                        {emp.email}
                      </td>
                      <td className="py-3.5 px-6 whitespace-nowrap">
                        <span className="capitalize text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700">
                          {emp.role || 'employee'}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleStatusToggle(emp)}
                          title="Click to toggle status"
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                          {isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Webcam photo button */}
                          <button
                            type="button"
                            onClick={() => setCameraModal(emp)}
                            title="Capture profile photo with webcam"
                            className="p-1.5 text-slate-600 hover:text-[#0B1B36] hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                          >
                            <Camera className="w-4 h-4 text-amber-600" />
                          </button>

                          {/* File upload photo */}
                          <label
                            title="Upload photo from disk"
                            className="p-1.5 text-slate-600 hover:text-[#0B1B36] hover:bg-slate-100 rounded-lg transition-colors cursor-pointer inline-flex items-center"
                          >
                            <Upload className="w-4 h-4" />
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="hidden"
                              onChange={(ev) => handlePhotoUploadFromFile(emp, ev.target.files?.[0])}
                            />
                          </label>

                          {/* Edit details */}
                          <button
                            type="button"
                            onClick={() => setEditModal({ ...emp })}
                            title="Edit Employee"
                            className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          {/* Reset password */}
                          <button
                            type="button"
                            onClick={() => {
                              setPasswordModal(emp);
                              setNewPassword('');
                            }}
                            title="Reset Password"
                            className="p-1.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <KeyRound className="w-4 h-4" />
                          </button>

                          {/* Delete employee */}
                          <button
                            type="button"
                            onClick={() => setDeleteConfirm(emp)}
                            title="Delete Employee"
                            className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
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

      {/* Create Employee Modal */}
      {createModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-bold text-lg text-slate-900">Add New Employee</h3>
              <button onClick={() => setCreateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4 pt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Employee ID</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. TDL006"
                  value={formData.employee_id}
                  onChange={(e) => setFormData({ ...formData, employee_id: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rajesh Kumar"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. rajesh@tdlgroup.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Initial Password</label>
                <input
                  type="password"
                  required
                  placeholder="Min 6 characters"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setCreateModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#0B1B36] text-white text-sm font-bold rounded-xl"
                >
                  {submitting ? 'Creating...' : 'Create Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Employee Modal */}
      {editModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-bold text-lg text-slate-900">Edit Employee: {editModal.employee_id}</h3>
              <button onClick={() => setEditModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEdit} className="space-y-4 pt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editModal.name}
                  onChange={(e) => setEditModal({ ...editModal, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={editModal.email}
                  onChange={(e) => setEditModal({ ...editModal, email: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Account Status</label>
                <select
                  value={editModal.account_status}
                  onChange={(e) => setEditModal({ ...editModal, account_status: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setEditModal(null)}
                  className="px-4 py-2 text-sm text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-[#0B1B36] text-white text-sm font-bold rounded-xl"
                >
                  {submitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Password Reset Modal */}
      {passwordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="font-bold text-lg text-slate-900 mb-2">
              Reset Password for {passwordModal.employee_id}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Enter a new secure password for {passwordModal.name}.
            </p>
            <form onSubmit={handlePasswordReset} className="space-y-4">
              <input
                type="password"
                required
                placeholder="New password (min 6 chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPasswordModal(null)}
                  className="px-4 py-2 text-sm text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || newPassword.length < 6}
                  className="px-4 py-2 bg-amber-600 text-white text-sm font-bold rounded-xl disabled:opacity-50"
                >
                  {submitting ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center shadow-2xl border border-slate-200">
            <Trash2 className="w-12 h-12 text-rose-500 mx-auto mb-3" />
            <h3 className="font-bold text-lg text-slate-900 mb-1">Delete Employee Account?</h3>
            <p className="text-xs text-slate-600 leading-relaxed mb-6">
              Are you sure you want to permanently delete <strong>{deleteConfirm.name} ({deleteConfirm.employee_id})</strong>? This will remove all personal records and trash their profile photo from Google Drive.
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 text-sm text-slate-600 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={submitting}
                className="px-5 py-2 bg-rose-600 text-white text-sm font-bold rounded-xl hover:bg-rose-700"
              >
                {submitting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Webcam Photo Capture Modal */}
      {cameraModal && (
        <CameraModal
          isOpen={Boolean(cameraModal)}
          onClose={() => setCameraModal(null)}
          onConfirm={handleWebcamPhotoConfirm}
          type="check-in"
        />
      )}
    </div>
  );
}
