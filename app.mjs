import { BOOKING_URL, PROCEDURES, GOALS, CLINICAL_NOTE, CATALOG_CHECKED, REGIONS, CATEGORY_LABELS, PROCEDURE_MAP } from './catalog.mjs?v=2';
import { moscowToday, addDays, daysBetween, nextAnnual, formatDate, plural, eligibleProcedures, chooseProcedure, createPlan, planText, exportCalendar, parseDate, normalizeGoals, resolveSelections, eligibleVariants, variantNeedsNeedles } from './planner.mjs?v=2';

const icons = {
  calendar: '<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M8 3v4m8-4v4M4 11h16m-11 4h2m3 0h1"/>',
  bookmark: '<path d="M6 4h12v17l-6-4-6 4V4Z"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  drop: '<path d="M12 3C10 7 5 11 5 15a7 7 0 0 0 14 0c0-4-5-8-7-12Z"/><path d="M8 15c0 2 1 3 3 3"/>',
  layers: '<path d="m12 3 10 5-10 5L2 8l10-5Zm-9 10 9 5 9-5M3 18l9 4 9-4"/>',
  face: '<path d="M5 4v8c0 5 3 9 7 9s7-4 7-9V4M8 10h1m6 0h1m-4 1v4m-3 2h6"/>',
  leaf: '<path d="M20 3C7 2 2 9 6 16c7 5 15 0 14-13Z"/><path d="M4 21 16 9m-6 6v-5m0 5h5"/>',
  smile: '<path d="M4 7v5a8 8 0 0 0 16 0V7M8 9h1m6 0h1m-8 6c2 2 6 2 8 0"/>',
  heart: '<path d="M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-4 5 2 10 8 15 6-5 12-10 8-15Z"/>',
  cake: '<path d="M4 12h16v9H4v-9Zm0 4c2 2 4-2 6 0s4-2 6 0 3 1 4 0M8 12V8m8 4V8m-4 4V6M8 4v1m8-1v1m-4-3v1"/>',
  tree: '<path d="m12 2-6 7h3l-5 6h4l-5 5h18l-5-5h4l-5-6h3l-6-7Zm0 18v3"/>',
  rings: '<circle cx="9" cy="14" r="6"/><circle cx="16" cy="14" r="5"/><path d="m5 5 4-3 4 3-4 3-4-3Z"/>',
  bag: '<rect x="4" y="7" width="16" height="14" rx="3"/><path d="M9 7V4h6v3M8 11v6m8-6v6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  shield: '<path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6l8-4Z"/><path d="m8 12 3 3 5-6"/>',
  body: '<path d="M8 3c0 4-3 5-3 9l2 9m9-18c0 4 3 5 3 9l-2 9M8 3h8M8 12c2 2 6 2 8 0"/>',
  hair: '<path d="M5 21V10a7 7 0 0 1 14 0v11M9 9v12m6-12v12M12 6v15"/>',
  flower: '<path d="M12 6c-4-7-10 1-5 5-7 2-2 11 4 6 1 8 10 4 7-2 8-2 4-11-2-8-1-7-7-6-4-1Z"/><circle cx="12" cy="12" r="2"/>'
};
const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.calendar}</svg>`;
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const main = document.querySelector('#main');
const modal = document.querySelector('#modal');
const EVENTS = [
  { id: 'newyear', name: 'Новый год', icon: 'tree' }, { id: 'birthday', name: 'День рождения', icon: 'cake' },
  { id: 'date', name: 'Свидание', icon: 'heart' }, { id: 'wedding', name: 'Свадьба', icon: 'rings' },
  { id: 'holiday', name: 'Отпуск', icon: 'bag' }, { id: 'custom', name: 'Моё событие', icon: 'calendar' }
];
const STORAGE_KEY = 'nouvelle.beauty-plan.v1';
const today = () => moscowToday();
let state = { view: 'planner', step: 1, eventId: 'newyear', eventName: 'Новый год', date: nextAnnual(12, 31), goal: 'glow', goals: ['glow'], choices: {}, manualServices: [], catalogQuery: '', catalogRegion: 'all', catalogCategory: 'all', gentle: true, course: false, screening: '', consent: false, procedureId: '', error: '', plan: null, saved: false, completed: [], month: nextAnnual(12, 31).slice(0, 7) };
let savedRecord = null;
try { const item = localStorage.getItem(STORAGE_KEY); if (item) { const parsed = JSON.parse(item); if ([1,2].includes(parsed?.version) && parseDate(parsed.input?.date) && (normalizeGoals(parsed.input).length || parsed.input.manualServices?.length)) savedRecord = parsed; } } catch { /* Private modes may disable storage. */ }
function notify(message) {
  const el = document.querySelector('#toast'); el.textContent = message; el.classList.add('visible');
  clearTimeout(notify.timer); notify.timer = setTimeout(() => el.classList.remove('visible'), 3500);
}
function go(view, scroll = true) {
  if (view === 'plan' && !state.plan && savedRecord) loadSaved();
  state.view = view; state.error = ''; render();
  if (scroll) { window.scrollTo({ top: 0, behavior: 'instant' }); main.focus({ preventScroll: true }); }
}
function render() {
  document.querySelectorAll('[data-view]').forEach(b => { const active = b.dataset.view === state.view; b.classList.toggle('active', active); b.setAttribute('aria-current', active ? 'page' : 'false'); });
  document.querySelectorAll('.saved-dot').forEach(el => { el.hidden = !savedRecord; });
  if (state.view === 'planner') renderPlanner();
  if (state.view === 'plan') renderPlan();
  if (state.view === 'catalog') renderCatalog();
  updateTelegramBack();
}
function stepNav() {
  return `<ol class="steps" aria-label="Этапы составления плана">${['Событие', 'Пожелания', 'Ваш план'].map((s, i) => `<li class="${state.step === i + 1 ? 'current' : state.step > i + 1 ? 'done' : ''}" ${state.step === i + 1 ? 'aria-current="step"' : ''}><span>${state.step > i + 1 ? icon('check') : i + 1}</span>${s}</li>`).join('')}</ol>`;
}
function renderPlanner() {
  main.innerHTML = `<section class="hero"><div><p class="eyebrow">НОВЕЛЛА О ЛЮБВИ К СЕБЕ</p><h1>Особенный день.<br><span>Ваша лучшая версия.</span></h1><p class="hero-copy">Красота начинается с заботы.<br>Спланируйте её в своём ритме.</p></div><div class="hero-note"><span>Бьюти-планер<br><strong>by Nouvelle</strong></span></div></section>
    <div class="planner-layout"><section class="form-panel" aria-label="Создание плана">${stepNav()}${state.step === 1 ? eventForm() : state.step === 2 ? wishesForm() : screeningForm()}</section><aside class="summary-panel" aria-label="Ваше событие">${summaryCard()}</aside></div>
    <section class="principles"><div>${icon('calendar')}<p><strong>От даты — к плану</strong><span>Процедуры с учётом времени до события</span></p></div><div>${icon('clock')}<p><strong>Время на восстановление</strong><span>Оставляем запас, чтобы не торопиться</span></p></div><div>${icon('shield')}<p><strong>Вместе с врачом</strong><span>Окончательный план — после консультации</span></p></div></section>`;
}
function eventForm() {
  return `<div class="section-heading"><span class="section-kicker">С ЧЕГО НАЧНЁМ</span><h2>К чему готовимся?</h2><p>Выберите повод, который хочется отметить.</p></div>
  <div class="event-grid" role="group" aria-label="Повод">${EVENTS.map(e => `<button class="event-tile ${state.eventId === e.id ? 'selected' : ''}" data-event="${e.id}" aria-pressed="${state.eventId === e.id}">${icon(e.icon)}<span>${e.name}</span>${state.eventId === e.id ? `<span class="selection-mark">${icon('check')}</span>` : ''}</button>`).join('')}</div>
  ${state.eventId === 'custom' ? `<label class="field-label" for="event-name">Название события</label><input id="event-name" maxlength="60" type="text" value="${escape(state.eventName === 'Моё событие' ? '' : state.eventName)}" placeholder="Например, встреча выпускников" autocomplete="off">` : ''}
  <div class="date-heading"><label class="field-label" for="event-date">Когда ваш особенный день?</label><span>Можно выбрать любую дату</span></div>
  <div class="date-input-wrap">${icon('calendar')}<input id="event-date" type="date" aria-describedby="date-help form-error" min="${addDays(today(), 1)}" max="${addDays(today(), 730)}" value="${escape(state.date)}" required></div>
  <div class="date-presets" aria-label="Ближайшие праздники"><button data-preset="newyear">31 декабря</button><button data-preset="valentine">14 февраля</button><button data-preset="march">8 марта</button><button data-action="custom-date">Своя дата</button></div>
  <p class="field-help" id="date-help">Начать можно заранее. Планер оставит время на консультацию и восстановление.</p>${formError()}
  <div class="form-actions"><span>Дальше — ваши пожелания</span><button class="button primary" data-action="next">Продолжить</button></div>`;
}

function wishesForm() {
 const selected=state.goals;
 const goalsHTML=REGIONS.map(region=>{
  const goals=GOALS.filter(g=>g.region===region.id);if(!goals.length)return '';
  const count=goals.filter(g=>selected.includes(g.id)).length;
  return `<details class="goal-section" ${['face','body'].includes(region.id)||count?'open':''}><summary>${region.title}${count?`<span>${count} выбрано</span>`:''}</summary><div class="goal-grid">${goals.map(g=>`<label class="goal-tile ${['expression','permanent','rehabilitation'].includes(g.id)?'wide-goal':''} ${selected.includes(g.id)?'selected':''}" for="goal-${g.id}">${icon(g.icon)}<span><strong>${g.title}</strong><small>${g.detail}</small></span><input id="goal-${g.id}" type="checkbox" data-goal-checkbox="${g.id}" ${selected.includes(g.id)?'checked':''}></label>`).join('')}</div></details>`;
 }).join('');
 return `<div class="section-heading"><span class="section-kicker">ТОЛЬКО ВАЖНОЕ ДЛЯ ВАС</span><h2>На чём сделаем акцент?</h2><p>Отметьте несколько областей — соберём их в один план.</p></div>${goalsHTML}
 <fieldset class="mode-field"><legend>Какие процедуры вам подходят?</legend><div class="segmented"><button data-gentle="true" class="${state.gentle?'active':''}" aria-pressed="${state.gentle}">Без уколов</button><button data-gentle="false" class="${!state.gentle?'active':''}" aria-pressed="${!state.gentle}">На всё готовы</button></div><p class="field-help">${state.gentle?'Уходы, массажи, пилинги и аппаратные методики без инъекций и микроигл.':'Можно рассмотреть и инъекции, и аппаратные методики. Конкретные процедуры согласуем с врачом.'}</p></fieldset>
 ${selected.length?`<div class="choices-heading"><h3>Ваши направления заботы</h3><p>Оставьте предложенный вариант или выберите другой.</p></div>${selected.map(goalChoiceHTML).join('')}`:''}
 ${state.manualServices.length?`<div class="manual-services"><h3>Добавлено из каталога</h3>${state.manualServices.map((item,i)=>{const p=PROCEDURE_MAP.get(item.procedureId),v=p?.variants.find(v=>v.id===item.variantId);return p?`<div><p><strong>${escape(p.title)}</strong>${v?`<span>${escape(v.title)}</span>`:''}</p><button class="text-button" data-remove-service="${i}">Убрать</button></div>`:'';}).join('')}</div>`:''}
 <button class="text-button" data-view="catalog">Добавить другую услугу из каталога</button>
 ${resolveSelections(state).some(s=>PROCEDURE_MAP.get(s.procedureId)?.courseSupported)?`<label class="check-row course-choice"><input id="course" type="checkbox" ${state.course?'checked':''}><span><strong>Рассмотреть курс</strong><small>Для методик с курсовыми программами добавим пример расписания. Число сеансов и интервалы согласуются со специалистом.</small></span></label>`:''}${formError()}
 <div class="form-actions"><button class="text-button" data-action="back">Назад</button><button class="button primary" data-action="next">Продолжить</button></div>`;
}
function goalChoiceHTML(id){
 const goal=GOALS.find(g=>g.id===id),options=eligibleProcedures({goal:id,gentle:state.gentle});
 const manual=state.manualServices.find(s=>PROCEDURE_MAP.get(s.procedureId)?.goals.includes(id));
 if(manual)return `<div class="goal-choice manual-choice"><strong>${escape(goal.title)}</strong><p>Услуга выбрана в каталоге: ${escape(PROCEDURE_MAP.get(manual.procedureId).title)}</p></div>`;
 const chosen=chooseProcedure({goal:id,gentle:state.gentle,procedureId:state.choices[id]?.procedureId});
 if(!chosen)return `<div class="goal-choice"><strong>${escape(goal.title)}</strong><p>В этом режиме варианты подберёт врач. Включим задачу в план для обсуждения.</p></div>`;
 const variants=eligibleVariants(chosen,id,state.gentle);
 return `<div class="goal-choice"><label class="field-label" for="choice-${id}">${escape(goal.title)}</label><select id="choice-${id}" data-goal-choice="${id}">${options.map(p=>`<option value="${p.id}" ${p.id===chosen.id?'selected':''}>${escape(p.title)}</option>`).join('')}</select><label class="variant-label" for="variant-${id}">Зона или вариант</label><select id="variant-${id}" data-goal-variant="${id}"><option value="">Подберёт специалист</option>${variants.map(v=>`<option value="${v.id}" ${state.choices[id]?.variantId===v.id?'selected':''}>${escape(v.title)}</option>`).join('')}</select>${chosen.doctorOnly?'<p class="field-help">Необходимость и дату этой услуги определит врач.</p>':''}</div>`;
}

function screeningForm() {
  return `<div class="section-heading"><span class="section-kicker">ЗАБОТА — ПРЕЖДЕ ВСЕГО</span><h2>Пара важных деталей</h2><p>Чтобы выбрать подходящий формат плана.</p></div>
  <div class="screening-intro">${icon('shield')}<p>Планер предназначен для взрослых. Он не проводит диагностику и не проверяет все противопоказания.</p></div>
  <fieldset class="screening"><legend>Есть ли особенности, которые нужно обсудить с врачом?</legend><p class="field-help">Беременность или грудное вскармливание, раздражение кожи, недавние процедуры, приём лекарств, хронические заболевания, аллергии — либо вам меньше 18 лет.</p>
  <label class="radio-row"><input type="radio" name="screening" value="clear" ${state.screening === 'clear' ? 'checked' : ''}><span>Мне 18+, перечисленного нет</span></label><label class="radio-row"><input type="radio" name="screening" value="consult" ${state.screening === 'consult' ? 'checked' : ''}><span>Есть особенности или я не уверена</span></label></fieldset>
  <p class="privacy-inline">Ответ используется только сейчас и не сохраняется. При особенностях здоровья предложим начать с консультации.</p>
  <label class="check-row consent"><input id="consent" type="checkbox" ${state.consent ? 'checked' : ''}><span>Понимаю, что это предварительный календарь. Процедуры и их сроки нужно согласовать с врачом.</span></label>${formError()}
  <div class="form-actions"><button class="text-button" data-action="back">Назад</button><button class="button primary" data-action="generate">Составить мой план</button></div>`;
}
function formError() { return `<p id="form-error" class="form-error" role="alert">${escape(state.error)}</p>`; }
function summaryCard() {
  let days = 0; try { days = daysBetween(today(), state.date); } catch { /* Invalid input handled on continue. */ }
  return `<div class="summary-top"><span class="eyebrow">В КАЛЕНДАРЕ ЗАБОТЫ</span>${icon('calendar')}</div><div class="countdown"><strong>${Math.max(0, days)}</strong><span>${plural(days, ['день', 'дня', 'дней'])}<br>до события</span></div><h3 class="summary-event">${escape(state.eventName)}</h3><p class="summary-date">${formatDate(state.date, { year: 'numeric' })}</p><div id="mini-calendar">${calendarHTML(state.date.slice(0, 7), [], state.date)}</div><div class="summary-foot">${icon('heart')}<p>Красота в вашем ритме.<br>Позаботимся о каждом этапе.</p></div>`;
}
function calendarHTML(month, visits = [], eventDate = '', navigation = false) {
  if (!/^\d{4}-\d{2}$/.test(month || '')) return '';
  const first = parseDate(`${month}-01`); if (!first) return '';
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const offset = (first.getUTCDay() + 6) % 7;
  const label = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first).replace(' г.', '');
  let cells = '<span></span>'.repeat(offset);
  for (let day = 1; day <= count; day++) {
    const date = `${month}-${String(day).padStart(2, '0')}`, visit = visits.find(v => v.date === date), isEvent = eventDate === date;
    const buffer = state.view === 'plan' && state.plan?.bufferStart && date > state.plan.bufferStart && date < eventDate;
    const title = isEvent ? state.eventName : visit ? visit.title : buffer ? 'Запас времени до события' : formatDate(date);
    cells += `<${navigation && visit ? 'button' : 'span'} ${navigation && visit ? `data-visit="${escape(visit.id)}"` : ''} class="cal-day ${isEvent ? 'event-day' : ''} ${visit ? 'visit-day' : ''} ${date === today() ? 'today' : ''} ${buffer ? 'buffer-day' : ''}" title="${escape(title)}" ${isEvent ? 'aria-label="День события"' : ''}>${day}${visit && !isEvent ? '<i></i>' : ''}</${navigation && visit ? 'button' : 'span'}>`;
  }
  return `<div class="calendar-heading">${navigation ? '<button class="icon-button previous" data-month="-1" aria-label="Предыдущий месяц">‹</button>' : ''}<strong>${label}</strong>${navigation ? '<button class="icon-button" data-month="1" aria-label="Следующий месяц">›</button>' : ''}</div><div class="calendar-week">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(d => `<span>${d}</span>`).join('')}</div><div class="calendar-days">${cells}</div>`;
}
function renderPlan() {
  const p = state.plan;
  if (!p) {
    main.innerHTML = `<section class="empty-state">${icon('bookmark')}<p class="eyebrow">ВАШ КАЛЕНДАРЬ ЗАБОТЫ</p><h1>Здесь будет ваш план</h1><p>${savedRecord && savedRecord.input.date <= today() ? 'Предыдущее событие уже прошло. Выберите новый повод для заботы о себе.' : 'Выберите событие, дату и пожелания — мы поможем распределить подготовку во времени.'}</p><button class="button primary" data-view="planner">Составить план</button></section>`;
    return;
  }
  const visits = p.visits.filter(v => v.kind === 'procedure');
  const consultations = p.visits.filter(v=>v.kind==='consultation');
  main.innerHTML = `<section class="result-heading"><div><p class="eyebrow">ВАШ ПРЕДВАРИТЕЛЬНЫЙ БЬЮТИ-ПЛАН</p><h1>Время для себя.<br><span>Всё по плану.</span></h1></div><button class="button secondary" data-action="edit-plan">Изменить план</button></section>
    <section class="event-banner"><div>${icon(EVENTS.find(e => e.id === state.eventId)?.icon || 'calendar')}<p><span>${escape(p.eventName)}</span><strong>${formatDate(p.eventDate, { year: 'numeric' })}</strong></p></div><div class="banner-count"><strong>${p.days}</strong><span>${plural(p.days, ['день', 'дня', 'дней'])}<br>на подготовку</span></div></section>
    <div class="result-layout"><section><div class="result-intro"><h2>${p.status === 'consultation' ? 'Начнём с разговора' : 'Ваш маршрут заботы'}</h2><p>${p.status === 'consultation' ? 'Согласуем комфортный формат подготовки с врачом.' : `${visits.length} ${plural(visits.length, ['процедура', 'процедуры', 'процедур'])} · ${consultations.length} ${plural(consultations.length,['консультация','консультации','консультаций'])}`}</p></div>
    ${p.messages.map(m => `<div class="inline-note result-note">${icon('info')}<p>${escape(m)}</p></div>`).join('')}
    <ol class="timeline">${p.visits.map(v => visitCard(v)).join('')}<li class="timeline-event"><span class="timeline-node">${icon('heart')}</span><p>${formatDate(p.eventDate)}<strong>${escape(p.eventName)}</strong><span>Наслаждайтесь своим особенным днём.</span></p></li></ol>
    ${pendingHTML(p)}<div class="clinical-note">${icon('shield')}<p>${CLINICAL_NOTE}</p></div><div class="plan-actions"><button class="button primary" data-action="save">${icon('bookmark')}${state.saved ? 'План сохранён' : 'Сохранить мой план'}</button><button class="button secondary" data-action="copy">Скопировать план</button></div><p class="field-help">Сохраняется в этом браузере на вашем устройстве. Выбранные даты не являются подтверждённой записью.</p></section>
    <aside class="plan-aside"><div class="result-calendar"><div class="summary-top"><span class="eyebrow">КАЛЕНДАРЬ ПОДГОТОВКИ</span>${icon('calendar')}</div>${calendarHTML(state.month, p.visits, p.eventDate, true)}<div class="calendar-legend"><span><i class="legend-visit"></i>Визит</span><span><i class="legend-event"></i>Событие</span><span><i class="legend-buffer"></i>Запас</span></div><button class="button secondary full" data-action="ics">${icon('download')}Скачать календарь</button><p class="field-help">Файл .ics для календаря телефона.<br>Даты визитов предварительные.</p></div>
    ${p.procedures.length ? `<div class="recovery-card">${icon('clock')}<p class="eyebrow">ВРЕМЯ ДЛЯ ВОССТАНОВЛЕНИЯ</p>${p.procedures.map(method=>`<div class="method-buffer"><strong>${escape(method.title)}</strong><span>${method.plannedCount} ${plural(method.plannedCount,['сеанс','сеанса','сеансов'])} · запас ${method.bufferDays} ${plural(method.bufferDays,['день','дня','дней'])}</span><button class="text-button" data-details="${method.id}" data-variant="${method.variantId||''}">О восстановлении</button></div>`).join('')}<p>Запас в календаре не является обещанным сроком восстановления.</p></div>` : ''}<a class="consult-card booking-link" href="${BOOKING_URL}" target="_blank" rel="noopener noreferrer"><strong>Познакомимся?</strong><span>Запишитесь на консультацию<br>в Нувель Клиник</span><span class="consult-cta">Выбрать удобное время</span></a></aside></div>
    <div class="manage-plan"><button class="text-button" data-action="print">Распечатать план</button>${savedRecord ? '<button class="text-button" data-action="delete">Удалить сохранённый план</button>' : ''}</div>`;
}
function visitCard(v) {
  const p = PROCEDURE_MAP.get(v.procedureId), isProcedure = v.kind === 'procedure', done = state.completed.includes(v.id);
  return `<li class="visit-card ${done ? 'completed' : ''}" id="visit-${escape(v.id)}"><span class="timeline-node">${icon(p?.icon || 'face')}</span><div class="visit-meta"><time datetime="${v.date}">${formatDate(v.date)}</time><span>${isProcedure ? `Сеанс ${v.session} из ${v.total}` : 'Первый шаг'}</span></div><h3>${escape(v.title)}</h3><p class="visit-subtitle">${escape(v.description)}</p>${isProcedure ? `<div class="visit-recovery">${icon('clock')}<span>Восстановление: ${escape(p.recovery)}</span></div><p class="visit-note">${escape(p.courseNote)}</p>` : '<p class="visit-note">Дата — ориентир для начала подготовки. Время приёма выберите при записи.</p>'}<div class="visit-actions"><a href="${BOOKING_URL}" target="_blank" rel="noopener noreferrer" class="button ${isProcedure ? 'secondary' : 'primary'} booking-link">${isProcedure ? 'Записаться' : 'Записаться к врачу'}</a>${isProcedure ? `<button class="text-button" data-details="${p.id}" data-variant="${v.variantId||''}">Подробнее</button>` : ''}<label class="done-label"><input type="checkbox" data-completed="${escape(v.id)}" ${done ? 'checked' : ''}><span>Пройдено</span></label></div></li>`;
}

function pendingHTML(plan){
 if(!plan.pending.length)return '';
 return `<section class="pending-section"><h2>Согласовать с врачом</h2><p>Эти услуги включены в ваш план. Даты определим на консультации.</p>${plan.pending.map(item=>`<article><h3>${escape(item.title)}</h3><p>${escape(item.reason)}</p><div><a class="button secondary booking-link" href="${BOOKING_URL}" target="_blank" rel="noopener noreferrer">Обсудить и записаться</a>${item.procedureId?`<button class="text-button" data-details="${item.procedureId}" data-variant="${item.variantId||''}">Подробнее</button>`:''}</div></article>`).join('')}</section>`;
}
function normalizeSearch(text){return String(text).toLocaleLowerCase('ru-RU').replaceAll('ё','е');}
function filteredCatalog(){
 const query=normalizeSearch(state.catalogQuery).trim();
 return PROCEDURES.filter(p=>(state.catalogRegion==='all'||p.regions.includes(state.catalogRegion))&&(state.catalogCategory==='all'||p.category===state.catalogCategory)&&(!query||normalizeSearch([p.title,p.subtitle,...p.variants.map(v=>v.title)].join(' ')).includes(query)));
}
function catalogCardsHTML(){
 const items=filteredCatalog();
 if(!items.length)return '<p class="catalog-empty">Ничего не нашлось. Попробуйте другое название или сбросьте фильтры.</p>';
 return items.map(p=>`<article class="procedure-card" data-procedure="${p.id}"><div class="procedure-icon">${icon(p.icon)}</div><span class="card-category">${CATEGORY_LABELS[p.category]}</span><h2>${escape(p.title)}</h2><p class="procedure-subtitle">${escape(p.subtitle)}</p><p>${escape(p.description)}</p><label class="variant-label" for="catalog-${p.id}">Зона или вариант · ${p.variants.length}</label><select id="catalog-${p.id}" data-catalog-variant="${p.id}"><option value="">Подберёт специалист</option>${p.variants.map(v=>`<option value="${v.id}">${escape(v.title)}</option>`).join('')}</select><dl><div><dt>${p.doctorOnly?'Дата':'Запас до события'}</dt><dd>${p.doctorOnly?'Согласует врач':p.category==='consultation'?'Начало подготовки':`${p.bufferDays} дней`}</dd></div><div><dt>Восстановление</dt><dd>${p.recovery}</dd></div></dl><div class="procedure-actions"><button class="text-button" data-details="${p.id}">Подробнее</button><button class="button secondary" data-use="${p.id}">В мой план</button></div></article>`).join('');
}
function updateCatalogResults(){
 document.querySelector('.catalog-grid').innerHTML=catalogCardsHTML();
 document.querySelector('#catalog-count').textContent=`Найдено: ${filteredCatalog().length} ${plural(filteredCatalog().length,['группа услуг','группы услуг','групп услуг'])}`;
}
function renderCatalog(){
 const total=PROCEDURES.reduce((count,p)=>count+p.variants.length,0);
 main.innerHTML=`<section class="catalog-heading"><p class="eyebrow">ЗАБОТА, КОТОРАЯ ВАМ ПОДХОДИТ</p><h1>Возможности Нувель</h1><p>Лицо, тело, волосы и здоровье.<br>Все услуги клиники в одном каталоге — выбирайте зоны и добавляйте в план.</p><span class="catalog-total">${total} вариантов услуг · ${PROCEDURES.length} направлений и методик</span></section><div class="catalog-tools"><label class="field-label" for="catalog-search">Найти услугу</label><input id="catalog-search" type="search" value="${escape(state.catalogQuery)}" placeholder="Например, массаж, спина или INDIBA" autocomplete="off"><div class="catalog-filter" role="group" aria-label="Область работы"><button class="filter-chip ${state.catalogRegion==='all'?'active':''}" data-region="all">Всё</button>${REGIONS.map(r=>`<button class="filter-chip ${state.catalogRegion===r.id?'active':''}" data-region="${r.id}">${r.title}</button>`).join('')}</div><label class="field-label" for="catalog-category">Тип услуги</label><select id="catalog-category"><option value="all">Все услуги</option>${Object.entries(CATEGORY_LABELS).map(([id,title])=>`<option value="${id}" ${state.catalogCategory===id?'selected':''}>${title}</option>`).join('')}</select><p id="catalog-count" class="field-help">Найдено: ${filteredCatalog().length} ${plural(filteredCatalog().length,['группа услуг','группы услуг','групп услуг'])}</p></div><div class="catalog-grid">${catalogCardsHTML()}</div><div class="clinical-note">${icon('info')}<p>Необходимость медицинских услуг и обследований определяет врач. Добавление в план не является назначением или подтверждённой записью.</p></div>`;
}
function openDetails(id,variantId=''){
 const p=PROCEDURE_MAP.get(id);if(!p)return;
 const v=p.variants.find(v=>v.id===variantId);
 document.querySelector('#modal-content').innerHTML=`<div class="modal-symbol">${icon(p.icon)}</div><p class="eyebrow">НОВЕЛЛА О ЗАБОТЕ</p><h2>${escape(p.title)}</h2><p class="procedure-subtitle">${escape(p.subtitle)}</p>${v?`<p class="chosen-variant">${escape(v.title)}</p>`:''}<p>${escape(p.description)}</p><h3>Восстановление</h3><p><strong>${p.recovery}.</strong> ${p.recoveryDetail}</p><h3>Сеансы и сроки</h3><p>${p.courseNote}</p>${p.doctorOnly?'<p>Необходимость, дату и число посещений определит профильный специалист.</p>':p.category==='consultation'?'<p>Начните подготовку с удобной даты консультации.</p>':`<p>Плановый запас до события: ${p.bufferDays} дней. Врач может рекомендовать больший интервал или перенести процедуру.</p>`}<details class="service-variants"><summary>Зоны и варианты услуги (${p.variants.length})</summary><ul>${p.variants.map(v=>`<li>${escape(v.title)}</li>`).join('')}</ul></details><p class="modal-disclaimer">${CLINICAL_NOTE}</p><a class="button primary full booking-link" href="${BOOKING_URL}" target="_blank" rel="noopener noreferrer">Обсудить с врачом</a>`;
 modal.showModal();
}

function showAbout() {
  document.querySelector('#modal-content').innerHTML = `<p class="eyebrow">НОВЕЛЛА О ЛЮБВИ К СЕБЕ</p><h2>О бьюти-планере</h2><p>Помогаем распределить подготовку к событию во времени. Можно выбрать несколько областей и услуг. Предварительный календарь разносит визиты во времени; совместимость методик подтверждает врач.</p><h3>Ваши данные</h3><p>Анкета обрабатывается на устройстве. Имя, телефон, профиль Telegram и медицинские документы не запрашиваются. Ответ об особенностях здоровья не сохраняется.</p><p>После нажатия «Сохранить» событие, дата, выбранные области, услуги и отметки визитов хранятся в локальном хранилище этого браузера. Синхронизации между устройствами и автоматических сообщений нет. Удалить данные можно в разделе «Мой план».</p><p>Хостинг и Telegram могут обрабатывать технические данные при открытии приложения. Кнопка записи открывает внешний сервис Klientiks с меткой utm_source=planer; дополнительные сведения из анкеты ему не передаются.</p><h3>Медицинская информация</h3><p>${CLINICAL_NOTE}</p><p>Каталог проверен ${formatDate(CATALOG_CHECKED, { year: 'numeric' })}. Сроки в календаре рассчитаны по редакционным шаблонам и требуют согласования с врачом клиники.</p><a class="button primary full booking-link" href="${BOOKING_URL}" target="_blank" rel="noopener noreferrer">Записаться на консультацию</a>`;
  modal.showModal();
}
function next() {
  state.error = '';
  if (state.step === 1) {
    if (!parseDate(state.date) || daysBetween(today(), state.date) < 1 || daysBetween(today(), state.date) > 730) state.error = 'Выберите дату начиная с завтрашнего дня, в пределах двух лет.';
    else if (state.eventId === 'custom' && !state.eventName.trim()) state.error = 'Напишите название события.';
  }
  if (state.step === 2 && !state.goals.length && !state.manualServices.length) state.error = 'Отметьте хотя бы одну область или добавьте услугу из каталога.';
  if (!state.error) state.step = Math.min(3, state.step + 1);
  render(); focusForm();
}
function focusForm() { document.querySelector('.form-panel')?.scrollIntoView({ behavior: 'instant', block: 'start' }); if (state.error) document.querySelector('#form-error')?.scrollIntoView({ block: 'center' }); }
function generate() {
  if (!state.screening) state.error = 'Выберите один из вариантов об особенностях здоровья.';
  else if (!state.consent) state.error = 'Подтвердите, что согласуете процедуры и сроки с врачом.';
  else {
    try { state.plan = createPlan(state); state.saved = false; state.completed = []; state.month = state.plan.visits[0].date.slice(0, 7); go('plan'); return; }
    catch (error) { state.error = error.message; }
  }
  render(); focusForm();
}
function savePlan() {
  if (!state.plan) return;
  try {
    savedRecord = { version: 2, input: state.plan.input, consultationOnly: state.plan.status === 'consultation', completed: state.completed, created: state.plan.created };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedRecord)); state.saved = true; render(); notify('План сохранён на этом устройстве');
  } catch { savedRecord = null; notify('Браузер не разрешает сохранение. Скопируйте план или скачайте календарь.'); }
}
function loadSaved() {
  if (!savedRecord || savedRecord.input.date <= today()) return;
  try {
    const input = savedRecord.input;
    const safe = {date:input.date,eventName:String(input.eventName||'').slice(0,60),eventId:EVENTS.some(e=>e.id===input.eventId)?input.eventId:'custom',goals:normalizeGoals(input),gentle:input.gentle!==false,course:input.course===true,choices:input.choices&&typeof input.choices==='object'?input.choices:{},manualServices:Array.isArray(input.manualServices)?input.manualServices.slice(0,100):[],procedureId:input.procedureId||'',screening:savedRecord.consultationOnly?'consult':'clear'};
    // Rebuild against today's date; never trust stored procedure text or old slots.
    state = { ...state, ...safe, plan: createPlan(safe), saved: true, completed: Array.isArray(savedRecord.completed) ? savedRecord.completed.filter(x => typeof x === 'string').slice(0, 500) : [] };
    state.month = state.plan.visits[0].date.slice(0, 7); state.screening = ''; state.consent = false;
  } catch { notify('Сохранённый план нужно составить заново.'); }
}
async function copyPlan() {
  const text = planText(state.plan);
  try { await navigator.clipboard.writeText(text); notify('План скопирован. Можно отправить врачу.'); }
  catch {
    document.querySelector('#modal-content').innerHTML = '<h2>Ваш план</h2><p>Выделите и скопируйте текст.</p><textarea class="copy-area" readonly aria-label="Текст плана"></textarea>';
    modal.querySelector('textarea').value = text; modal.showModal(); modal.querySelector('textarea').select();
  }
}
async function downloadICS() {
  const content = exportCalendar(state.plan), file = new File([content], 'nouvelle-beauty-plan.ics', { type: 'text/calendar;charset=utf-8' });
  if (navigator.canShare?.({ files: [file] }) && navigator.share) {
    try { await navigator.share({ files: [file], title: 'Мой предварительный план Нувель' }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(file), a = document.createElement('a'); a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  notify('Календарь подготовлен. При ограничениях Telegram используйте «Скопировать план».');
}
function updateSummary() { const el = document.querySelector('.summary-panel'); if (el) el.innerHTML = summaryCard(); }
document.addEventListener('input', e => {
  if (e.target.id === 'event-name') { state.eventName = e.target.value; updateSummary(); }
  if (e.target.id === 'event-date') { state.date = e.target.value; updateSummary(); }
  if(e.target.id==='catalog-search'){state.catalogQuery=e.target.value;updateCatalogResults();}
});
document.addEventListener('change', e => {
  const el = e.target;
  if(el.dataset.goalCheckbox){const id=el.dataset.goalCheckbox;state.goals=el.checked?[...new Set([...state.goals,id])]:state.goals.filter(g=>g!==id);state.goal=state.goals[0]||'';delete state.choices[id];state.error='';render();document.querySelector(`#goal-${id}`)?.focus({preventScroll:true});}
  if(el.dataset.goalChoice){state.choices[el.dataset.goalChoice]={procedureId:el.value,variantId:''};render();}
  if(el.dataset.goalVariant){const id=el.dataset.goalVariant,p=chooseProcedure({goal:id,gentle:state.gentle,procedureId:state.choices[id]?.procedureId});state.choices[id]={procedureId:p.id,variantId:el.value};}
  if(el.id==='catalog-category'){state.catalogCategory=el.value;updateCatalogResults();}
  if (el.id === 'course') state.course = el.checked;
  if (el.id === 'consent') state.consent = el.checked;
  if (el.name === 'screening') state.screening = el.value;
  if (el.dataset.completed) {
    state.completed = el.checked ? [...new Set([...state.completed, el.dataset.completed])] : state.completed.filter(v => v !== el.dataset.completed);
    el.closest('.visit-card')?.classList.toggle('completed', el.checked);
    if (state.saved && savedRecord) { try { savedRecord.completed = state.completed; localStorage.setItem(STORAGE_KEY, JSON.stringify(savedRecord)); } catch { notify('Не удалось сохранить отметку.'); } }
  }
});
document.addEventListener('click', e => {
  const el = e.target.closest('button, a'); if (!el) return;
  if (el.classList.contains('booking-link') && telegram?.initData && telegram.openLink) { e.preventDefault(); try { telegram.openLink(BOOKING_URL); } catch { window.open(BOOKING_URL, '_blank', 'noopener,noreferrer'); } return; }
  if (el.dataset.view) { go(el.dataset.view); return; }
  if (el.dataset.event) { const event = EVENTS.find(v => v.id === el.dataset.event); state.eventId = event.id; state.eventName = event.name; if (event.id === 'newyear') state.date = nextAnnual(12, 31); state.error = ''; render(); return; }
  if (el.dataset.preset) { const preset = { newyear: [12, 31, 'Новый год'], valentine: [2, 14, 'День всех влюблённых'], march: [3, 8, '8 Марта'] }[el.dataset.preset]; state.date = nextAnnual(preset[0], preset[1]); state.eventId = el.dataset.preset === 'newyear' ? 'newyear' : 'custom'; state.eventName = preset[2]; state.error = ''; render(); return; }
  if(el.dataset.gentle){state.gentle=el.dataset.gentle==='true';state.choices={};state.course=false;render();return;}
  if(el.dataset.details){openDetails(el.dataset.details,el.dataset.variant||el.closest('.procedure-card')?.querySelector('[data-catalog-variant]')?.value||'');return;}
  if(el.dataset.removeService!==undefined){state.manualServices.splice(Number(el.dataset.removeService),1);render();return;}
  if(el.dataset.use){
    const p=PROCEDURE_MAP.get(el.dataset.use),variantId=el.closest('.procedure-card')?.querySelector('[data-catalog-variant]')?.value||'',variant=p.variants.find(v=>v.id===variantId);
    if(!state.manualServices.some(s=>s.procedureId===p.id&&s.variantId===variantId))state.manualServices.push({procedureId:p.id,variantId});
    if(!state.goals.some(id=>p.goals.includes(id)))state.goals.push(p.goals[0]);
    if(variantNeedsNeedles(p,variant))state.gentle=false;
    state.step=2;go('planner');notify('Услуга добавлена в ваш план');return;
  }
  if(el.dataset.region){state.catalogRegion=el.dataset.region;renderCatalog();return;}
  if (el.dataset.month) { const [year, month] = state.month.split('-').map(Number), date = new Date(Date.UTC(year, month - 1 + Number(el.dataset.month), 1)); const next = date.toISOString().slice(0, 7); if (next >= today().slice(0, 7) && next <= state.plan.eventDate.slice(0, 7)) { state.month = next; render(); } return; }
  if (el.dataset.visit) { document.querySelector(`#visit-${CSS.escape(el.dataset.visit)}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  switch (el.dataset.action) {
    case 'next': next(); break;
    case 'back': state.step = Math.max(1, state.step - 1); state.error = ''; render(); focusForm(); break;
    case 'generate': generate(); break;
    case 'edit-plan': state.step = 1; state.screening = ''; state.consent = false; go('planner'); break;
    case 'save': savePlan(); break;
    case 'copy': copyPlan(); break;
    case 'ics': downloadICS(); break;
    case 'about': showAbout(); break;
    case 'print': window.print(); break;
    case 'close-modal': modal.close(); break;
    case 'custom-date': { const input = document.querySelector('#event-date'); try { input.showPicker(); } catch { input.focus(); } break; }
    case 'delete': document.querySelector('#modal-content').innerHTML = '<h2>Удалить сохранённый план?</h2><p>Событие, даты и отметки визитов будут удалены из этого браузера.</p><button class="button primary full" data-action="confirm-delete">Удалить план</button><button class="button secondary full" data-action="close-modal">Оставить</button>'; modal.showModal(); break;
    case 'confirm-delete': try { localStorage.removeItem(STORAGE_KEY); savedRecord = null; state.saved = false; state.plan = null; state.completed = []; modal.close(); go('plan'); notify('Сохранённый план удалён'); } catch { notify('Браузер не разрешает удаление. Очистите данные сайта в его настройках.'); } break;
  }
});
modal.addEventListener('click', e => { if (e.target === modal) { const r = modal.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close(); } });
document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
let telegram = window.Telegram?.WebApp;
let telegramInitialized = false;
function telegramBack() { if (modal.open) modal.close(); else if (state.view !== 'planner') go('planner'); else if (state.step > 1) { state.step--; render(); } }
function updateTelegramBack() { try { if (telegram?.initData && telegram.BackButton) (state.view !== 'planner' || state.step > 1) ? telegram.BackButton.show() : telegram.BackButton.hide(); } catch { /* Works in a browser too. */ } }
function initializeTelegram() {
 try {
  telegram = window.Telegram?.WebApp;
  if (telegram?.initData && !telegramInitialized) {
    telegramInitialized = true;
    telegram.ready(); telegram.expand(); telegram.setHeaderColor('#ffffff'); telegram.setBackgroundColor('#ffffff');
    if (telegram.isVersionAtLeast?.('7.10')) telegram.setBottomBarColor('#ffffff');
    telegram.BackButton?.onClick(telegramBack);
    const syncInsets = () => { const safe = telegram.contentSafeAreaInset || {}; const system = telegram.safeAreaInset || {}; document.documentElement.style.setProperty('--tg-top-inset', `${Math.max(safe.top || 0, system.top || 0)}px`); document.documentElement.style.setProperty('--tg-bottom-inset', `${Math.max(safe.bottom || 0, system.bottom || 0)}px`); };
    syncInsets(); telegram.onEvent('safeAreaChanged', syncInsets); telegram.onEvent('contentSafeAreaChanged', syncInsets);
    updateTelegramBack();
  }
 } catch { /* A missing/older Telegram bridge never blocks the planner. */ }
}
document.querySelector('#telegram-sdk')?.addEventListener('load', initializeTelegram, { once: true });
initializeTelegram();
render();
