export function istParts(date) {
  const d = new Date(date.getTime() + 330 * 60000);
  return { y:d.getUTCFullYear(), m:d.getUTCMonth(), d:d.getUTCDate() };
}
export function daySlots(y,m,d) {
  const weekday = new Date(Date.UTC(y,m,d)).getUTCDay();
  if (weekday !== 0 && weekday !== 6) return [];
  return [10,11,12,14,15,16,17].map(h => new Date(Date.UTC(y,m,d,h-5,30)).toISOString());
}
export function validSlot(iso) {
  if (typeof iso !== "string" || !Number.isFinite(Date.parse(iso))) return false;
  const dt = new Date(iso);
  if (dt.getTime() < Date.now()+120000) return false;
  const p = istParts(dt);
  return daySlots(p.y,p.m,p.d).some(s => new Date(s).getTime() === dt.getTime());
}
export function dateKey(y,m,d) { return `${y}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`; }
export function fmt(iso) {
  return new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",weekday:"short",day:"numeric",month:"short",hour:"numeric",minute:"2-digit"}).format(new Date(iso));
}
