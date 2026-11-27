export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function addDays(dateString, amount) {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function formatBR(dateString) {
  return new Date(`${dateString}T00:00:00.000Z`).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

export function uniqueSuffix() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
