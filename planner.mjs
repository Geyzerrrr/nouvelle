import { PROCEDURES, GOALS, CLINICAL_NOTE } from './catalog.mjs';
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
export function eligibleProcedures({ goal = 'glow', gentle = true } = {}) {
  return PROCEDURES.filter(p => p.goals.includes(goal) && (!gentle || p.category === 'care'));
}
export function chooseProcedure(input) {
  const options = eligibleProcedures(input);
  if (options.some(p => p.id === input.procedureId)) return options.find(p => p.id === input.procedureId);
  const preferred = { glow: 'histolab-glow', hydration: input.gentle ? 'histolab-hydration' : 'biorevitalization', texture: 'mandelac', tone: 'ipl', firmness: 'rf', expression: 'botulinum', lips: 'lips' };
  return options.find(p => p.id === preferred[input.goal]) || options[0] || null;
}
export function createPlan(input, today = moscowToday()) {
  if (!parseDate(input.date)) throw new Error('Выберите корректную дату события.');
  const days = daysBetween(today, input.date);
  if (days < 1) throw new Error('Выберите событие начиная с завтрашнего дня.');
  if (days > 730) throw new Error('Выберите дату в пределах двух лет.');
  if (!GOALS.some(g => g.id === input.goal)) throw new Error('Выберите цель подготовки.');
  const eventName = String(input.eventName || 'Моё событие').trim().slice(0, 60) || 'Моё событие';
  const base = { version: 1, created: today, eventDate: input.date, eventName, goal: input.goal, days, note: CLINICAL_NOTE, input: { date: input.date, eventName, eventId: input.eventId, goal: input.goal, gentle: !!input.gentle, course: !!input.course, procedureId: input.procedureId || '' }, visits: [], procedure: null, messages: [], courseComplete: true };
  // The private screening answer is not included in the saved/exported plan.
  if (input.screening !== 'clear') {
    base.status = 'consultation';
    base.messages.push('Начните с консультации. При беременности, грудном вскармливании, лечении, раздражении кожи, недавних вмешательствах или сомнениях календарь процедур составляет врач.');
    base.visits.push({ id: 'consultation', kind: 'consultation', date: today, title: 'Консультация косметолога', description: 'Обсудить цель и дату события, особенности здоровья и допустимые методы подготовки.' });
    return base;
  }
  let procedure = chooseProcedure(input);
  if (!procedure && input.gentle) {
    base.messages.push('Для выбранной цели нужен осмотр врача. В бережном режиме можно обсудить только уход за свежестью и комфортом кожи — он не заменяет коррекцию выбранной задачи.');
    procedure = PROCEDURES.find(p => p.id === 'histolab-glow');
  }
  if (!procedure) throw new Error('Не удалось подобрать вариант. Начните с консультации.');
  // Reserve at least 2 days to consult before the first possible procedure.
  const firstPossible = addDays(today, 2);
  if (daysBetween(firstPossible, input.date) < procedure.bufferDays) {
    base.messages.push(`Для «${procedure.title}» планер оставляет ${procedure.bufferDays} дней до события и время на консультацию. Сейчас времени меньше.`);
    const care = PROCEDURES.find(p => p.id === (input.goal === 'hydration' ? 'histolab-hydration' : 'histolab-glow'));
    if (procedure.category !== 'care' && daysBetween(firstPossible, input.date) >= care.bufferDays) {
      procedure = care;
      base.messages.push('В календаре — более спокойный вариант ухода для обсуждения. Он не заменяет первоначальную задачу; интенсивную коррекцию можно запланировать после события.');
    } else {
      base.status = 'consultation';
      base.messages.push('До события не предлагаем новые процедуры. Обсудите с врачом привычный уход; не добавляйте незнакомые средства самостоятельно.');
      base.visits.push({ id: 'consultation', kind: 'consultation', date: today, title: 'Консультация косметолога', description: 'Согласовать привычный уход перед близким событием.' });
      return base;
    }
  }
  base.status = 'draft';
  base.procedure = procedure;
  const lastDate = addDays(input.date, -procedure.bufferDays);
  const desired = input.course && procedure.courseSupported ? procedure.sessions : 1;
  const capacity = procedure.intervalDays ? Math.floor(daysBetween(firstPossible, lastDate) / procedure.intervalDays) + 1 : 1;
  const count = Math.min(desired, Math.max(1, capacity));
  base.courseComplete = count === desired;
  if (!base.courseComplete) base.messages.push(`Полный пример курса (${desired} сеанса) не помещается без сокращения интервалов. В календаре ${count}; это часть курса. Врач решит, есть ли смысл начинать до события.`);
  if (input.course && !procedure.courseSupported) base.messages.push('Для этой процедуры курс автоматически не назначается. В календаре один сеанс; необходимость повторений определит врач.');
  const firstDate = addDays(lastDate, -((count - 1) * procedure.intervalDays));
  base.visits.push({ id: 'consultation', kind: 'consultation', date: today, title: 'Консультация косметолога', description: 'Согласовать методику, количество сеансов, даты и персональный уход.' });
  for (let i = 0; i < count; i++) base.visits.push({ id: `${procedure.id}-${i + 1}`, kind: 'procedure', date: addDays(firstDate, i * procedure.intervalDays), title: procedure.title, description: procedure.subtitle, session: i + 1, total: count });
  base.bufferStart = lastDate;
  base.bufferDays = procedure.bufferDays;
  return base;
}
export function planText(plan) {
  return [`Нувель • Бьюти-планер`, `${plan.eventName} — ${formatDate(plan.eventDate, { year: 'numeric' })}`, '', 'ПРЕДВАРИТЕЛЬНЫЙ ПЛАН ДЛЯ ОБСУЖДЕНИЯ С ВРАЧОМ', ...plan.messages.map(m => `• ${m}`), '', ...plan.visits.map(v => `${formatDate(v.date)} — ${v.title}${v.session ? ` (${v.session}/${v.total})` : ''}`), ...(plan.procedure ? ['', `Восстановление: ${plan.procedure.recovery}. ${plan.procedure.recoveryDetail}`, `Запас до события: ${plan.bufferDays} дней.`] : []), '', CLINICAL_NOTE].join('\n');
}
function escapeICS(s) { return String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,'); }
function foldICS(line) {
  const encoder = new TextEncoder(); let lines = [], part = '';
  for (const char of line) { if (encoder.encode(part + char).length > 73) { lines.push(part); part = ' '; } part += char; }
  lines.push(part); return lines.join('\r\n');
}
export function exportCalendar(plan, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const events = [...plan.visits, { id: 'event', kind: 'event', date: plan.eventDate, title: plan.eventName, description: 'Ваш особенный день.' }];
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nouvelle Clinic//Beauty Planner//RU', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Нувель — предварительный план'];
  for (const v of events) lines.push('BEGIN:VEVENT', `UID:${v.id}-${v.date}-${plan.eventDate}@nouvelle-beauty-planner`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${v.date.replaceAll('-', '')}`, `DTEND;VALUE=DATE:${addDays(v.date, 1).replaceAll('-', '')}`, `SUMMARY:${escapeICS(v.kind === 'event' ? v.title : `Обсудить: ${v.title}`)}`, `DESCRIPTION:${escapeICS(v.kind === 'event' ? v.description : `${v.description}\nПредварительная дата. Запись не подтверждена.\n${plan.note}`)}`, 'STATUS:TENTATIVE', 'TRANSP:TRANSPARENT', 'END:VEVENT');
  lines.push('END:VCALENDAR');
  return lines.map(foldICS).join('\r\n') + '\r\n';
}
