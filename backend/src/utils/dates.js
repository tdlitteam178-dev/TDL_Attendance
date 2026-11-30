// Date and time utilities in Asia/Kolkata (IST, UTC+05:30)

export const TIMEZONE = 'Asia/Kolkata';

// Returns today's date in IST formatted as YYYY-MM-DD
export function todayIST() {
  const d = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(d);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

// Returns current time in IST formatted as HH:mm:ss
export function nowTimeIST() {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date());
}

// Returns formatted date for displays: DD Mon YYYY
export function formatISTDate(date) {
  if (!date) return '-';
  const d = new Date(date);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

// Returns formatted time: hh:mm:ss A
export function formatISTTime(timestampOrTime) {
  if (!timestampOrTime) return '-';
  // If it's already HH:mm:ss string:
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
    timeZone: TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(d);
}
