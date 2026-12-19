import { sqlClient, json } from "../../lib/db.js";
import { isAdmin } from "../../lib/auth.js";

export default async function handler(req,res){
  res.setHeader("Cache-Control","no-store, no-cache, must-revalidate, max-age=0");
  if(!isAdmin(req)) return json(res,401,{error:"Sign in required"});
  if(req.method!=="GET") return json(res,405,{error:"Method not allowed"});

  try{
    const sql=sqlClient();
    await sql`CREATE TABLE IF NOT EXISTS metric_events (
      id BIGSERIAL PRIMARY KEY,
      event_id TEXT UNIQUE NOT NULL,
      session_id TEXT NOT NULL,
      event_name TEXT NOT NULL,
      path TEXT,
      referrer TEXT,
      utm_source TEXT,
      utm_medium TEXT,
      utm_campaign TEXT,
      utm_content TEXT,
      utm_term TEXT,
      booking_code TEXT,
      metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`;

    // CREATE TABLE IF NOT EXISTS does not repair an older table.
    // Bring older analytics tables up to the current reporting schema.
    await sql`ALTER TABLE metric_events ADD COLUMN IF NOT EXISTS event_id TEXT`;
    await sql`ALTER TABLE metric_events ADD COLUMN IF NOT EXISTS session_id TEXT`;
    await sql`ALTER TABLE metric_events ADD COLUMN IF NOT EXISTS event_name TEXT`;
    await sql`ALTER TABLE metric_events ADD COLUMN IF NOT EXISTS path TEXT`;
    await sql`ALTER TABLE metric_events ADD COLUMN IF NOT EXISTS referrer TEXT`;
    await sql`ALTER TABLE metric_events ADD COLUMN IF NOT EXISTS utm_source TEXT`;
    await sql`ALTER TABLE metric_events ADD COLUMN IF NOT EXISTS utm_medium TEXT`;
    await sql`ALTER TABLE metric_events ADD COLUMN IF NOT EXISTS utm_campaign TEXT`;
    await sql`ALTER TABLE metric_events ADD COLUMN IF NOT EXISTS utm_content TEXT`;
    await sql`ALTER TABLE metric_events ADD COLUMN IF NOT EXISTS utm_term TEXT`;
    await sql`ALTER TABLE metric_events ADD COLUMN IF NOT EXISTS booking_code TEXT`;
    await sql`ALTER TABLE metric_events ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb`;
    await sql`ALTER TABLE metric_events ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now()`;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS metric_events_event_id_uidx ON metric_events(event_id)`;
    await sql`CREATE INDEX IF NOT EXISTS metric_events_created_at_idx ON metric_events(created_at DESC)`;

    const totalsResult=await sql`SELECT
      COUNT(*) FILTER(WHERE event_name='page_view')::int AS page_views,
      COUNT(DISTINCT session_id) FILTER(WHERE event_name='page_view')::int AS visitors,
      COUNT(*) FILTER(WHERE event_name='booking_cta_click')::int AS cta_clicks,
      COUNT(*) FILTER(WHERE event_name='booking_modal_open')::int AS booking_opens,
      COUNT(*) FILTER(WHERE event_name='slot_selected')::int AS slot_selections,
      COUNT(*) FILTER(WHERE event_name='booking_created')::int AS bookings_created,
      COUNT(*) FILTER(WHERE event_name='payment_submitted')::int AS payments_submitted,
      COUNT(*) FILTER(WHERE event_name='booking_confirmed')::int AS bookings_confirmed
      FROM metric_events WHERE created_at>=now()-interval '30 days'`;
    const byEvent=await sql`SELECT event_name,COUNT(*)::int AS count,COUNT(DISTINCT session_id)::int AS visitors FROM metric_events WHERE created_at>=now()-interval '30 days' GROUP BY event_name ORDER BY count DESC`;
    const daily=await sql`SELECT to_char(day,'DD Mon') AS day,views,visitors,bookings FROM (
      SELECT date_trunc('day',created_at) AS day,
      COUNT(*) FILTER(WHERE event_name='page_view')::int AS views,
      COUNT(DISTINCT session_id) FILTER(WHERE event_name='page_view')::int AS visitors,
      COUNT(*) FILTER(WHERE event_name='booking_created')::int AS bookings
      FROM metric_events WHERE created_at>=now()-interval '30 days' GROUP BY 1
    ) d ORDER BY day`;
    const topSources=await sql`SELECT COALESCE(NULLIF(utm_source,''),'Direct / unknown') AS source,
      COUNT(*) FILTER(WHERE event_name='page_view')::int AS visits,
      COUNT(*) FILTER(WHERE event_name='booking_created')::int AS bookings
      FROM metric_events WHERE created_at>=now()-interval '30 days'
      GROUP BY 1 ORDER BY visits DESC LIMIT 10`;
    const recent=await sql`SELECT event_name,path,referrer,utm_source,utm_campaign,booking_code,created_at FROM metric_events ORDER BY created_at DESC LIMIT 100`;
    const funnelResult=await sql`SELECT
      COUNT(DISTINCT session_id) FILTER(WHERE event_name='page_view')::int AS visits,
      COUNT(DISTINCT session_id) FILTER(WHERE event_name='booking_modal_open')::int AS opened_booking,
      COUNT(DISTINCT session_id) FILTER(WHERE event_name='slot_selected')::int AS selected_slot,
      COUNT(DISTINCT session_id) FILTER(WHERE event_name='booking_created')::int AS submitted_booking,
      COUNT(DISTINCT session_id) FILTER(WHERE event_name='payment_submitted')::int AS submitted_payment,
      COUNT(DISTINCT session_id) FILTER(WHERE event_name='booking_confirmed')::int AS confirmed
      FROM metric_events WHERE created_at>=now()-interval '30 days'`;

    return json(res,200,{
      range:"30d",
      totals:totalsResult[0]||{},
      byEvent,
      daily,
      topSources,
      recent,
      funnel:funnelResult[0]||{}
    });
  }catch(e){
    console.error("Admin metrics query failed:",e);
    return json(res,500,{error:"Metrics query failed. Check the metrics function logs."});
  }
}
