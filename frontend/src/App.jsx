import React from 'react';
import { Routes, Route, Navigate } from 'react-router';
import { useAuth } from './hooks/useAuth.js';
import { AppLayout } from './layouts/AppLayout.jsx';
import { Login } from './pages/Login.jsx';
import { EmployeeDashboard } from './pages/EmployeeDashboard.jsx';
import { AttendanceHistory } from './pages/AttendanceHistory.jsx';
import { EmployeeProfile } from './pages/EmployeeProfile.jsx';
import { AdminDashboard } from './pages/AdminDashboard.jsx';
import { EmployeeManagement } from './pages/EmployeeManagement.jsx';
import { AttendanceReports } from './pages/AttendanceReports.jsx';

export function App() {
  const { user, token } = useAuth();

  return (
    <Routes>
      {/* Public Route */}
      <Route
        path="/login"
        element={
          token && user ? (
            <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />
          ) : (
            <Login />
          )
        }
      />

      {/* Root redirect */}
      <Route
        path="/"
        element={
          <Navigate to={user?.role === 'admin' ? '/admin' : '/dashboard'} replace />
        }
      />

      {/* Employee Protected Routes */}
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<EmployeeDashboard />} />
        <Route path="/history" element={<AttendanceHistory />} />
        <Route path="/profile" element={<EmployeeProfile />} />
      </Route>

      {/* Admin Protected Routes */}
      <Route element={<AppLayout requireAdmin />}>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/employees" element={<EmployeeManagement />} />
        <Route path="/admin/reports" element={<AttendanceReports />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
