import { sqlClient, json, body, clean } from "../lib/db.js";
const allowed=new Set(["page_view","booking_cta_click","booking_modal_open","date_selected","slot_selected","booking_started","booking_created","payment_submitted","booking_confirmed","booking_cancelled","upi_app_selected","language_selected","faq_opened","booking_details_started"]);
export default async function handler(req,res){
 if(req.method!=="POST")return json(res,405,{error:"Method not allowed"});
 const b=body(req),event_name=clean(b.event_name,40),session_id=clean(b.session_id,80),event_id=clean(b.event_id,100);
 if(!allowed.has(event_name)||!/^[a-zA-Z0-9_-]{12,80}$/.test(session_id)||!/^[a-zA-Z0-9_-]{12,100}$/.test(event_id))return json(res,400,{error:"Invalid event"});
 const path=clean(b.path,240),referrer=clean(b.referrer,500),booking_code=clean(b.booking_code,40);
 const meta=b.metadata&&typeof b.metadata==="object"&&!Array.isArray(b.metadata)?JSON.stringify(b.metadata).slice(0,1500):"{}";
 try{
  const sql=sqlClient();
  await sql`CREATE TABLE IF NOT EXISTS metric_events (id BIGSERIAL PRIMARY KEY,event_id TEXT UNIQUE NOT NULL,session_id TEXT NOT NULL,event_name TEXT NOT NULL,path TEXT,referrer TEXT,utm_source TEXT,utm_medium TEXT,utm_campaign TEXT,utm_content TEXT,utm_term TEXT,booking_code TEXT,metadata JSONB NOT NULL DEFAULT '{}'::jsonb,created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
  await sql`INSERT INTO metric_events(event_id,session_id,event_name,path,referrer,utm_source,utm_medium,utm_campaign,utm_content,utm_term,booking_code,metadata) VALUES(${event_id},${session_id},${event_name},${path},${referrer},${clean(b.utm_source,160)},${clean(b.utm_medium,160)},${clean(b.utm_campaign,160)},${clean(b.utm_content,160)},${clean(b.utm_term,160)},${booking_code},${meta}::jsonb) ON CONFLICT(event_id) DO NOTHING`;
  return json(res,202,{ok:true});
 }catch(e){return json(res,500,{error:"Could not record event"});}
}
