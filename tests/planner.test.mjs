import test from 'node:test';
import assert from 'node:assert/strict';
import { PROCEDURES, GOALS } from '../catalog.mjs';
import { moscowToday, parseDate, addDays, daysBetween, nextAnnual, createPlan, exportCalendar, planText } from '../planner.mjs';
const TODAY = '2026-12-15';
const base = { date: '2026-12-31', eventName: 'Новый год', eventId: 'newyear', goal: 'glow', gentle: true, course: false, screening: 'clear' };
test('calendar dates, leap years and Moscow midnight are deterministic', () => {
  assert.equal(parseDate('2027-02-29'), null);
  assert.equal(parseDate('2028-02-29')?.toISOString().slice(0, 10), '2028-02-29');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1);
  assert.equal(moscowToday(new Date('2026-12-14T21:00:00Z')), '2026-12-15');
  assert.equal(nextAnnual(12, 31, '2027-01-01'), '2027-12-31');
  assert.equal(nextAnnual(2, 14, '2027-03-01'), '2028-02-14');
});
test('invalid, past, same-day and excessive event dates are rejected', () => {
  for (const date of ['', 'not-a-date', '2027-02-30', '2026-12-14', TODAY, '2030-01-01']) assert.throws(() => createPlan({ ...base, date }, TODAY));
  assert.throws(() => createPlan({ ...base, goal: 'unknown' }, TODAY));
});
test('a 16-day gentle plan has a consultation, one care visit and a seven-day buffer', () => {
  const plan = createPlan(base, TODAY);
  assert.equal(plan.status, 'draft');
  assert.equal(plan.visits[0].kind, 'consultation');
  assert.equal(plan.visits[1].date, '2026-12-24');
  assert.equal(plan.visits.length, 2);
  assert.equal(plan.procedure.category, 'care');
  assert.equal(plan.bufferDays, 7);
});
test('close events and screening uncertainty produce consultation only', () => {
  for (const screening of ['consult', '', undefined]) {
    const plan = createPlan({ ...base, date: addDays(TODAY, 150), gentle: false, goal: 'lips', screening }, TODAY);
    assert.equal(plan.procedure, null); assert.equal(plan.visits.length, 1); assert.equal(plan.visits[0].kind, 'consultation');
    assert.equal(plan.input.screening, undefined);
  }
  for (const days of [1, 2, 8]) assert.equal(createPlan({ ...base, date: addDays(TODAY, days) }, TODAY).status, 'consultation');
});
test('too-short invasive plans fall back explicitly and never squeeze recovery', () => {
  const plan = createPlan({ ...base, goal: 'lips', gentle: false }, TODAY);
  assert.equal(plan.procedure.category, 'care');
  assert.ok(plan.messages.some(m => m.includes('не заменяет')));
  assert.equal(plan.visits.filter(v => v.kind === 'procedure').length, 1);
});
test('course fits its intervals, with explicit partial-course notice when needed', () => {
  const input = { ...base, goal: 'texture', gentle: false, procedureId: 'mandelac', course: true };
  const full = createPlan({ ...input, date: addDays(TODAY, 100) }, TODAY);
  const visits = full.visits.filter(v => v.kind === 'procedure');
  assert.equal(visits.length, 3); assert.equal(full.courseComplete, true);
  assert.equal(daysBetween(visits[0].date, visits[1].date), 21);
  assert.equal(daysBetween(visits[1].date, visits[2].date), 21);
  const partial = createPlan({ ...input, date: addDays(TODAY, 50) }, TODAY);
  assert.equal(partial.visits.filter(v => v.kind === 'procedure').length, 2);
  assert.equal(partial.courseComplete, false);
  assert.ok(partial.messages.some(m => m.includes('часть курса')));
});
test('scheduling invariants hold for every goal across 730 days, both modes and course choices', () => {
  for (const goal of GOALS) for (const gentle of [true, false]) for (const course of [true, false]) for (let days = 1; days <= 730; days++) {
    const plan = createPlan({ ...base, goal: goal.id, gentle, course, date: addDays(TODAY, days) }, TODAY);
    const visits = plan.visits.filter(v => v.kind === 'procedure');
    if (plan.status === 'consultation') assert.equal(visits.length, 0);
    else {
      assert.ok(plan.procedure);
      assert.ok(visits.every(v => v.date >= addDays(TODAY, 2)));
      assert.ok(visits.every(v => daysBetween(v.date, plan.eventDate) >= plan.procedure.bufferDays));
      if (gentle) assert.equal(plan.procedure.category, 'care');
      for (let i = 1; i < visits.length; i++) assert.ok(daysBetween(visits[i - 1].date, visits[i].date) >= plan.procedure.intervalDays);
      assert.ok(new Set(visits.map(v => v.title)).size <= 1);
    }
  }
});
test('ICS contains tentative all-day events, escaped text, CRLF and valid UTF-8 folding', () => {
  const plan = createPlan({ ...base, eventName: 'Событие, с; деталями\nНовая строка ' + 'Я'.repeat(50) }, TODAY);
  const content = exportCalendar(plan, new Date('2026-12-15T12:00:00Z'));
  assert.ok(content.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.equal((content.match(/BEGIN:VEVENT/g) || []).length, plan.visits.length + 1);
  assert.equal((content.match(/STATUS:TENTATIVE/g) || []).length, plan.visits.length + 1);
  assert.ok(content.includes('DTSTART;VALUE=DATE:20261231'));
  assert.ok(content.includes('Событие\\, с\\; деталями\\n'));
  assert.ok(content.split('\r\n').every(line => new TextEncoder().encode(line).length <= 75));
  assert.ok(planText(plan).includes('ПРЕДВАРИТЕЛЬНЫЙ ПЛАН'));
});
test('catalog procedures are real named services with source, reserve and individual recovery information', () => {
  assert.equal(new Set(PROCEDURES.map(p => p.id)).size, PROCEDURES.length);
  for (const p of PROCEDURES) { assert.equal(p.source, 'https://nouvelle.clinic/price'); assert.ok(p.bufferDays > 0); assert.ok(p.recoveryDetail.length > 50); }
});
