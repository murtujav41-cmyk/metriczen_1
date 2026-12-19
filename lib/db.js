import { neon } from "@neondatabase/serverless";
export function sqlClient() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  return neon(process.env.DATABASE_URL);
}
export function json(res, status, data) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8").send(JSON.stringify(data));
}
export function body(req) {
  if (typeof req.body === "object" && req.body) return req.body;
  try { return JSON.parse(req.body || "{}"); } catch { return {}; }
}
export function clean(v, n=200) { return typeof v === "string" ? v.trim().slice(0,n) : ""; }
