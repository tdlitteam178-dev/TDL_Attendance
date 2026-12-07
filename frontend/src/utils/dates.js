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

function parseTimeToSeconds(timeStr) {
  if (typeof timeStr !== 'string') return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return null;
  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  const s = parseInt(match[3] || '0', 10);
  if (h > 23 || m > 59 || s > 59) return null;
  return h * 3600 + m * 60 + s;
}

export function calculateWorkingHours(rec) {
  if (!rec) return '-';

  if (rec.is_corrected && rec.check_in && rec.check_out) {
    const inSec = parseTimeToSeconds(rec.check_in);
    const outSec = parseTimeToSeconds(rec.check_out);
    if (inSec !== null && outSec !== null) {
      return `${Math.max(0, (outSec - inSec) / 3600).toFixed(2)} hrs`;
    }
  }

  if (rec.check_in_timestamp && rec.check_out_timestamp) {
    const diffMs = new Date(rec.check_out_timestamp).getTime() - new Date(rec.check_in_timestamp).getTime();
    if (!Number.isNaN(diffMs)) {
      return `${Math.max(0, diffMs / (1000 * 60 * 60)).toFixed(2)} hrs`;
    }
  }

  if (rec.check_in && rec.check_out) {
    const inSec = parseTimeToSeconds(rec.check_in);
    const outSec = parseTimeToSeconds(rec.check_out);
    if (inSec !== null && outSec !== null) {
      return `${Math.max(0, (outSec - inSec) / 3600).toFixed(2)} hrs`;
    }
  }

  if (rec.working_hours !== null && rec.working_hours !== undefined && rec.working_hours !== '') {
    return `${Number(rec.working_hours).toFixed(2)} hrs`;
  }

  return '-';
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
