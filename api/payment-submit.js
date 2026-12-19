import { sqlClient, json, body, clean } from "../lib/db.js";
export default async function handler(req,res) {
  if(req.method!=="POST") return json(res,405,{error:"Method not allowed"});
  const b=body(req);
  if(b.website) return json(res,400,{error:"Unable to process request"});
  const code=clean(b.booking_code,40).toUpperCase(), email=clean(b.email,180).toLowerCase(), reference=clean(b.payment_reference,100), session_id=clean(b.session_id,80);
  if(!/^VALI-[A-F0-9]{8}$/.test(code)||!email.includes("@")||reference.length<5) return json(res,400,{error:"Enter booking code, registered email and UPI transaction reference"});
  try {
    const sql=sqlClient();
    const rows=await sql`UPDATE bookings SET payment_reference=${reference},status='payment_submitted',updated_at=now() WHERE booking_code=${code} AND lower(email)=${email} AND status='pending_payment' AND created_at>now()-interval '30 minutes' RETURNING booking_code,start_at,status`;
    if(!rows.length) return json(res,404,{error:"Booking not found, expired or already submitted"});
    if(/^[a-zA-Z0-9_-]{12,80}$/.test(session_id)){
      await sql`CREATE TABLE IF NOT EXISTS metric_events (id BIGSERIAL PRIMARY KEY,event_id TEXT UNIQUE NOT NULL,session_id TEXT NOT NULL,event_name TEXT NOT NULL,path TEXT,referrer TEXT,utm_source TEXT,utm_medium TEXT,utm_campaign TEXT,utm_content TEXT,utm_term TEXT,booking_code TEXT,metadata JSONB NOT NULL DEFAULT '{}'::jsonb,created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
      await sql`INSERT INTO metric_events(event_id,session_id,event_name,booking_code) VALUES (${'payment-'+code+'-'+Date.now()},${session_id},'payment_submitted',${code}) ON CONFLICT(event_id) DO NOTHING`;
    }
    return json(res,200,{booking:rows[0],message:"Payment reference submitted. Your appointment will be confirmed after manual verification."});
  } catch(e) { return json(res,500,{error:"Could not submit payment reference"}); }
}
