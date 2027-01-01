export const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

export const formatDateShort = (value) =>
  new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

export const todayIso = () => {
  // built from the LOCAL date parts on purpose: toISOString() reports the UTC
  // date, which in India is still yesterday between midnight and 5:30am
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
};

export const isoFromDate = (date) => {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

export const dateFromIso = (iso) => {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
};

export const addDays = (iso, days) => {
  const date = new Date(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

export const formatTime = (hhmm) => {
  if (!hhmm) return '';

  const [hours, minutes] = hhmm.split(':').map(Number);
  const period = hours < 12 ? 'am' : 'pm';
  const hour = hours % 12 === 0 ? 12 : hours % 12;

  return `${hour}:${String(minutes).padStart(2, '0')} ${period}`;
};


export const isUpcoming = (appointment) => {
  if (!['awaiting_payment', 'pending', 'confirmed'].includes(appointment.status)) return false;

  const date = appointment.date.slice(0, 10);
  const today = todayIso();

  // past or future day: the date alone settles it
  if (date !== today) return date > today;

  const [hours, minutes] = (appointment.endTime ?? '23:59').split(':').map(Number);
  const now = new Date();
  return hours * 60 + minutes > now.getHours() * 60 + now.getMinutes();
};

export const minutesUntil = (value, hhmm) => {
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number);
  const [hours, mins] = hhmm.split(':').map(Number);

  const now = new Date();
  const days =
    (Date.UTC(year, month - 1, day) -
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) /
    86400000;

  return days * 1440 + hours * 60 + mins - (now.getHours() * 60 + now.getMinutes());
};

/** A friendly greeting for the dashboard header. */
export const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

/** How many minutes a slot runs for, from its two "HH:MM" ends. */
export const durationMinutes = (start, end) => {
  if (!start || !end) return null;

  const toMinutes = (hhmm) => {
    const [hours, mins] = hhmm.split(':').map(Number);
    return hours * 60 + mins;
  };

  return toMinutes(end) - toMinutes(start);
};

// "today", "tomorrow", "in 4 days", "3 days ago".

export const relativeDay = (value) => {
  const date = new Date(value);
  const target = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());

  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  const days = Math.round((target - today) / (24 * 60 * 60 * 1000));

  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days === -1) return 'yesterday';
  if (days > 1) return `in ${days} days`;
  return `${Math.abs(days)} days ago`;
};

export const dateParts = (value) => {
  const date = new Date(value);
  return {
    day: date.toLocaleDateString('en-IN', { day: 'numeric', timeZone: 'UTC' }),
    month: date.toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' }).toUpperCase(),
    weekday: date.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' }),
  };
};

// "just now", "12 minutes ago", "3 hours ago", then the date. For timestamps.
export const timeAgo = (value) => {
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);

  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;

  return formatDate(value);
};

