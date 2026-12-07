import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { Avatar } from './Avatar.jsx';
import {
  Clock,
  LogOut,
  UserCheck,
  Calendar,
  Users,
  FileBarChart,
  User,
  Shield,
} from 'lucide-react';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [timeStr, setTimeStr] = useState('');

  const isAdmin = user?.role === 'admin';

  // Live IST Clock (shown in header for Admin view)
  useEffect(() => {
    if (!isAdmin) return;
    const updateTime = () => {
      const now = new Date();
      const formatted = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }).format(now);
      setTimeStr(formatted);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [isAdmin]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Branding */}
          <div className="flex items-center gap-3">
            <Link to={isAdmin ? '/admin' : '/dashboard'} className="flex items-center gap-3 group">
              <img
                src="/tdl-logo.png"
                alt="TDL Group"
                className="w-10 h-10 object-contain group-hover:scale-105 transition-transform"
              />
              <div>
                <span className="font-extrabold text-lg tracking-tight text-[#0B1B36] block leading-none">
                  TDL GROUP
                </span>
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mt-0.5">
                  Attendance System • Movie Makers
                </span>
              </div>
            </Link>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            {isAdmin ? (
              <>
                <Link
                  to="/admin"
                  className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                    location.pathname === '/admin'
                      ? 'bg-slate-100 text-[#0B1B36]'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Shield className="w-4 h-4 text-blue-600" />
                  Dashboard
                </Link>
                <Link
                  to="/admin/employees"
                  className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                    location.pathname === '/admin/employees'
                      ? 'bg-slate-100 text-[#0B1B36]'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Users className="w-4 h-4 text-emerald-600" />
                  Employees
                </Link>
                <Link
                  to="/admin/reports"
                  className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                    location.pathname === '/admin/reports'
                      ? 'bg-slate-100 text-[#0B1B36]'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <FileBarChart className="w-4 h-4 text-purple-600" />
                  Reports & Exports
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/dashboard"
                  className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                    location.pathname === '/dashboard'
                      ? 'bg-slate-100 text-[#0B1B36]'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <UserCheck className="w-4 h-4 text-emerald-600" />
                  Mark Attendance
                </Link>
                <Link
                  to="/history"
                  className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                    location.pathname === '/history'
                      ? 'bg-slate-100 text-[#0B1B36]'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Calendar className="w-4 h-4 text-blue-600" />
                  My History
                </Link>
                <Link
                  to="/profile"
                  className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                    location.pathname === '/profile'
                      ? 'bg-slate-100 text-[#0B1B36]'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <User className="w-4 h-4 text-slate-600" />
                  Profile
                </Link>
              </>
            )}
          </nav>

          {/* Right Section: Live Clock (Admin) & User Info */}
          <div className="flex items-center gap-4">
            {isAdmin && (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200/80 text-slate-700 font-mono text-xs font-semibold">
                <Clock className="w-3.5 h-3.5 text-blue-600 animate-pulse" />
                <span>{timeStr || 'Loading...'} IST</span>
              </div>
            )}

            {/* User Profile Pill */}
            <div className={`flex items-center gap-3 ${isAdmin ? 'pl-2 border-l border-slate-200' : ''}`}>
              <Avatar
                name={user?.name}
                employeeId={user?.employee_id}
                photoDriveId={user?.photo_drive_file_id}
                size="sm"
              />
              <div className="hidden lg:block text-left">
                <span className="block text-xs font-bold text-slate-900 leading-tight">
                  {user?.name || user?.username}
                </span>
                <span className="block text-[11px] text-slate-500 uppercase tracking-wider font-semibold">
                  {user?.employee_id || (isAdmin ? 'Admin' : 'Employee')}
                </span>
              </div>

              <button
                onClick={handleLogout}
                title="Sign Out"
                className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
