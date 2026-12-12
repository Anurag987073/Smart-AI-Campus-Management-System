// Attendance dates are stored as UTC-midnight Dates built from a YYYY-MM-DD string,
// so "which day" never shifts with server time zone.
const tz = () => process.env.APP_TIMEZONE || 'Asia/Kolkata';

export const todayISO = () => new Intl.DateTimeFormat('en-CA', { timeZone: tz() }).format(new Date());
export const toUTCDate = (iso) => new Date(`${iso}T00:00:00.000Z`);
export const isValidISO = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(toUTCDate(s).getTime());
export const toISO = (d) => new Date(d).toISOString().slice(0, 10);
export const weekdayOfISO = (iso) => toUTCDate(iso).getUTCDay();
export const addDaysISO = (iso, n) => toISO(new Date(toUTCDate(iso).getTime() + n * 86400000));
