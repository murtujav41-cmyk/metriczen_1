import { sqlClient, json, body, clean } from "../../lib/db.js";
import { isAdmin } from "../../lib/auth.js";
export default async function handler(req,res) {
  if (!isAdmin(req)) return json(res,401,{error:"Sign in required"});
  if (req.method!=="POST") return json(res,405,{error:"Method not allowed"});
  const b=body(req), action=clean(b.action,30), id=Number(b.id);
  try {
    const sql=sqlClient();
    if (action==="confirm") {
      const link=clean(b.meet_link,500);
      if (!/^https:\/\/(meet\.google\.com|[\w.-]+\.zoom\.us)\//i.test(link)) return json(res,400,{error:"Enter a valid Google Meet or Zoom link"});
      const rows=await sql`UPDATE bookings SET status='confirmed',meet_link=${link},updated_at=now() WHERE id=${id} AND status='payment_submitted' RETURNING booking_code`;
      if (!rows.length) return json(res,409,{error:"Booking not found or payment reference not submitted"});
      return json(res,200,{ok:true,message:"Booking confirmed. Share the meeting link with the participant."});
    }
    if (!Number.isInteger(id)||id<1) return json(res,400,{error:"Invalid booking"});
    if (!["cancelled","completed","rejected"].includes(action)) return json(res,400,{error:"Unsupported action"});
    const rows=await sql`UPDATE bookings SET status=${action},updated_at=now() WHERE id=${id} RETURNING booking_code`;
    if (!rows.length) return json(res,404,{error:"Booking not found"});
    return json(res,200,{ok:true,message:"Booking updated"});
  } catch(e) { return json(res,500,{error:"Could not update booking"}); }
}
