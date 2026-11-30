import React, { useState, useEffect } from 'react';
import { api } from '../services/api.js';

export function Avatar({ name = '', employeeId, photoDriveId, size = 'md', className = '' }) {
  const [blobUrl, setBlobUrl] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);

  const getInitials = (n) => {
    if (!n) return 'TD';
    const parts = n.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-base font-semibold',
    xl: 'w-24 h-24 text-2xl font-bold',
    '2xl': 'w-32 h-32 text-3xl font-bold',
  };

  useEffect(() => {
    let active = true;
    let objUrl = null;

    if (!employeeId || !photoDriveId) {
      setBlobUrl(null);
      setLoadFailed(false);
      return;
    }

    setLoadFailed(false);
    api.get(`/employees/${employeeId}/photo`, { responseType: 'blob' })
      .then((blob) => {
        if (!active) return;
        objUrl = URL.createObjectURL(blob);
        setBlobUrl(objUrl);
      })
      .catch(() => {
        if (!active) return;
        setLoadFailed(true);
      });

    return () => {
      active = false;
      if (objUrl) {
        URL.revokeObjectURL(objUrl);
      }
    };
  }, [employeeId, photoDriveId]);

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 border border-slate-200 shadow-xs select-none ${sizeClasses[size] || sizeClasses.md} ${className}`}
    >
      {blobUrl && !loadFailed ? (
        <img
          src={blobUrl}
          alt={name}
          className="w-full h-full object-cover"
          onError={() => setLoadFailed(true)}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 to-[#0B1B36] text-white">
          <span>{getInitials(name)}</span>
        </div>
      )}
    </div>
  );
}
