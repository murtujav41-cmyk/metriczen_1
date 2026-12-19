import crypto from "node:crypto";
const cookieName = "metriczen_admin";
function sign(value) {
  return crypto.createHmac("sha256", process.env.SESSION_SECRET || "").update(value).digest("hex");
}
export function makeCookie() {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now()+7*24*60*60*1000 })).toString("base64url");
  return `${cookieName}=${payload}.${sign(payload)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=604800`;
}
export function clearCookie() {
  return `${cookieName}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
}
export function isAdmin(req) {
  if (!process.env.SESSION_SECRET) return false;
  const raw = (req.headers.cookie || "").split(";").map(x=>x.trim()).find(x=>x.startsWith(cookieName+"="));
  if (!raw) return false;
  const token = raw.slice(cookieName.length+1).split(".");
  if (token.length !== 2) return false;
  const expected = sign(token[0]);
  if (token[1].length !== expected.length || !crypto.timingSafeEqual(Buffer.from(token[1]),Buffer.from(expected))) return false;
  try { return JSON.parse(Buffer.from(token[0],"base64url").toString()).exp > Date.now(); } catch { return false; }
}
