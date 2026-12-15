const DAY = 86400000;
export function moscowToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const value = name => parts.find(p => p.type === name).value;
  return `${value('year')}-${value('month')}-${value('day')}`;
}
export function parseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return null;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isNaN(+date) || date.toISOString().slice(0, 10) !== value ? null : date;
}
export function addDays(value, days) {
  const date = parseDate(value);
  if (!date || !Number.isInteger(days)) throw new Error('Некорректная дата');
  return new Date(+date + days * DAY).toISOString().slice(0, 10);
}
export function daysBetween(a, b) {
  const start = parseDate(a), end = parseDate(b);
  if (!start || !end) throw new Error('Некорректная дата');
  return Math.round((+end - +start) / DAY);
}
export function nextAnnual(month, day, today = moscowToday()) {
  let year = Number(today.slice(0, 4));
  let candidate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  if (candidate <= today) candidate = `${year + 1}${candidate.slice(4)}`;
  return candidate;
}
export function formatDate(value, options = {}) {
  const date = parseDate(value);
  return date ? new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC', day: 'numeric', month: 'long', ...options }).format(date) : 'Выберите дату';
}
export function plural(number, words) {
  const n = Math.abs(number) % 100, m = n % 10;
  return words[(n > 10 && n < 20) ? 2 : m === 1 ? 0 : m >= 2 && m <= 4 ? 1 : 2];
}
