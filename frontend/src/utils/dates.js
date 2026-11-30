// Formatting helpers for IST timezone

export function formatISTDate(date) {
  if (!date) return '-';
  const d = new Date(date);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatISTTime(timestampOrTime) {
  if (!timestampOrTime) return '--:-- --';
  if (typeof timestampOrTime === 'string' && /^\d{2}:\d{2}(:\d{2})?$/.test(timestampOrTime)) {
    const [h, m, s = '00'] = timestampOrTime.split(':');
    const dummy = new Date(2000, 0, 1, parseInt(h, 10), parseInt(m, 10), parseInt(s, 10));
    return new Intl.DateTimeFormat('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(dummy);
  }
  const d = new Date(timestampOrTime);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(d);
}

export function getStatusBadge(status) {
  const st = (status || '').toLowerCase();
  switch (st) {
    case 'present':
    case 'checked_out':
      return {
        label: 'Present / Checked Out',
        color: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-500/20',
        dot: 'bg-emerald-500',
      };
    case 'incomplete':
      return {
        label: 'Checked In (Pending Check-Out)',
        color: 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-500/20',
        dot: 'bg-amber-500',
      };
    case 'absent':
      return {
        label: 'Absent',
        color: 'bg-rose-50 text-rose-700 border-rose-200 ring-rose-500/20',
        dot: 'bg-rose-500',
      };
    default:
      return {
        label: status || 'Not Marked',
        color: 'bg-slate-100 text-slate-700 border-slate-200 ring-slate-500/20',
        dot: 'bg-slate-400',
      };
  }
}
