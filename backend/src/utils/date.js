'use strict';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function isDateString(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isTimeString(value) {
  return typeof value === 'string' && TIME_RE.test(value);
}

function todayISO(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

function addDays(dateStr, amount) {
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

function daysBetween(from, to) {
  const a = Date.parse(`${from}T00:00:00.000Z`);
  const b = Date.parse(`${to}T00:00:00.000Z`);
  return Math.round((b - a) / 86400000);
}

function mondayOf(dateStr) {
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  const weekday = date.getUTCDay(); // 0 = domingo
  return addDays(dateStr, weekday === 0 ? -6 : 1 - weekday);
}

function firstDayOfMonth(dateStr) {
  return `${dateStr.slice(0, 7)}-01`;
}

function rangeForPeriod(period, referenceDate) {
  if (period === 'month') {
    const from = firstDayOfMonth(referenceDate);
    const nextMonth = addDays(from, 32).slice(0, 7);
    return { from, to: addDays(`${nextMonth}-01`, -1) };
  }
  const from = mondayOf(referenceDate);
  return { from, to: addDays(from, 6) };
}

/**
 * Conta dias consecutivos com estudo terminando em `asOf`.
 * `allowYesterdayAnchor` permite manter a ofensiva quando o último estudo foi ontem
 * (uso do dashboard); ao registrar uma sessão usamos false pois o dia já é considerado.
 */
function computeStreak(dateStrings, asOf, { allowYesterdayAnchor = true } = {}) {
  const days = new Set(dateStrings.filter((date) => date <= asOf));
  let cursor = asOf;
  if (!days.has(cursor) && allowYesterdayAnchor) cursor = addDays(cursor, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function minutesToHours(minutes) {
  return Math.round((minutes / 60) * 100) / 100;
}

function timeToMinutes(time) {
  const [hours, mins] = time.split(':').map(Number);
  return hours * 60 + mins;
}

module.exports = {
  DATE_RE,
  isDateString,
  isTimeString,
  todayISO,
  addDays,
  daysBetween,
  mondayOf,
  firstDayOfMonth,
  rangeForPeriod,
  computeStreak,
  minutesToHours,
  timeToMinutes,
};
