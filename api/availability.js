import { sqlClient, json } from "../lib/db.js";
import { istParts, daySlots, dateKey, fmt } from "../lib/slots.js";
export default async function handler(req,res) {
  if(req.method!=="GET") return json(res,405,{error:"Method not allowed"});
  res.setHeader("Cache-Control","no-store, no-cache, must-revalidate, max-age=0");
  try {
    const sql=sqlClient();
    await sql`UPDATE bookings SET status='expired',updated_at=now() WHERE status='pending_payment' AND created_at < now()-interval '30 minutes'`;
    const p=istParts(new Date());
    const rows=await sql`SELECT start_at FROM bookings WHERE status IN ('pending_payment','payment_submitted','confirmed') AND start_at>=now()-interval '1 hour' AND start_at<now()+interval '35 days'`;
    const taken=new Set(rows.map(x=>new Date(x.start_at).toISOString()));
    const days=[];
    for(let i=0;i<35;i++){
      const d=new Date(Date.UTC(p.y,p.m,p.d+i)), y=d.getUTCFullYear(),m=d.getUTCMonth(),day=d.getUTCDate();
      const slots=daySlots(y,m,day).filter(s=>Date.parse(s)>Date.now()+120000).map(start_at=>({start_at,label:fmt(start_at),available:!taken.has(start_at)}));
      if(slots.length) days.push({date:dateKey(y,m,day),label:new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",weekday:"long",day:"numeric",month:"short"}).format(new Date(Date.UTC(y,m,day,6))),slots});
    }
    return json(res,200,{days,timezone:"Asia/Kolkata",duration_minutes:45,price_inr:249});
  } catch(e){ return json(res,500,{error:"Could not load availability"}); }
}
