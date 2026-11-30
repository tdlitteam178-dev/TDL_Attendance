import React, { useState } from 'react';

export function Avatar({ name = '', employeeId, photoDriveId, size = 'md', className = '' }) {
  const [imgError, setImgError] = useState(false);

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

  const hasPhoto = Boolean(photoDriveId || employeeId);
  const photoUrl = employeeId
    ? `/api/employees/${employeeId}/photo?t=${photoDriveId || '1'}`
    : null;

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 border border-slate-200 shadow-xs select-none ${sizeClasses[size] || sizeClasses.md} ${className}`}
    >
      {hasPhoto && !imgError && photoUrl ? (
        <img
          src={photoUrl}
          alt={name}
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 to-[#0B1B36] text-white">
          <span>{getInitials(name)}</span>
        </div>
      )}
    </div>
  );
}
