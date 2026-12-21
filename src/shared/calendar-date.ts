export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const midnight = value + "T00:00:00.000Z";
  const timestamp = Date.parse(midnight);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString() === midnight;
}
