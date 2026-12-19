import { sqlClient, json, body, clean } from "../../lib/db.js";
import { isAdmin } from "../../lib/auth.js";
export default async function handler(req,res) {
  if (!isAdmin(req)) return json(res,401,{error:"Sign in required"});
  if (req.method!=="POST") return json(res,405,{error:"Method not allowed"});
  const b=body(req), action=clean(b.action,30), id=Number(b.id);
  try {
    const sql=sqlClient();
    await sql`CREATE TABLE IF NOT EXISTS metric_events (id BIGSERIAL PRIMARY KEY,event_id TEXT UNIQUE NOT NULL,session_id TEXT NOT NULL,event_name TEXT NOT NULL,path TEXT,referrer TEXT,utm_source TEXT,utm_medium TEXT,utm_campaign TEXT,utm_content TEXT,utm_term TEXT,booking_code TEXT,metadata JSONB NOT NULL DEFAULT '{}'::jsonb,created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
    if (action==="confirm") {
      const link=clean(b.meet_link,500);
      if (!/^https:\/\/(meet\.google\.com|[\w.-]+\.zoom\.us)\//i.test(link)) return json(res,400,{error:"Enter a valid Google Meet or Zoom link"});
      const rows=await sql`UPDATE bookings SET status='confirmed',meet_link=${link},updated_at=now() WHERE id=${id} AND status='payment_submitted' RETURNING booking_code`;
      if (!rows.length) return json(res,409,{error:"Booking not found or payment reference not submitted"});
      const eventRows=await sql`SELECT session_id FROM metric_events WHERE booking_code=${rows[0].booking_code} AND event_name='booking_created' ORDER BY created_at DESC LIMIT 1`;
      if(eventRows.length) await sql`INSERT INTO metric_events(event_id,session_id,event_name,booking_code) VALUES (${'confirmed-'+rows[0].booking_code},${eventRows[0].session_id},'booking_confirmed',${rows[0].booking_code}) ON CONFLICT(event_id) DO NOTHING`;
      return json(res,200,{ok:true,message:"Booking confirmed. Share the meeting link with the participant."});
    }
    if (!Number.isInteger(id)||id<1) return json(res,400,{error:"Invalid booking"});
    if (!["cancelled","completed","rejected"].includes(action)) return json(res,400,{error:"Unsupported action"});
    const rows=await sql`UPDATE bookings SET status=${action},updated_at=now() WHERE id=${id} RETURNING booking_code`;
    if (!rows.length) return json(res,404,{error:"Booking not found"});
    if(action==="cancelled"){
      const ev=await sql`SELECT session_id FROM metric_events WHERE booking_code=${rows[0].booking_code} AND event_name='booking_created' ORDER BY created_at DESC LIMIT 1`;
      if(ev.length) await sql`INSERT INTO metric_events(event_id,session_id,event_name,booking_code) VALUES (${'cancelled-'+rows[0].booking_code},${ev[0].session_id},'booking_cancelled',${rows[0].booking_code}) ON CONFLICT(event_id) DO NOTHING`;
    }
    return json(res,200,{ok:true,message:"Booking updated"});
  } catch(e) { return json(res,500,{error:"Could not update booking"}); }
}
