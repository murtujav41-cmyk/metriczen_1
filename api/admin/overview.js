import { sqlClient, json } from "../../lib/db.js";
import { isAdmin } from "../../lib/auth.js";
export default async function handler(req,res) {
  if (!isAdmin(req)) return json(res,401,{error:"Sign in required"});
  if (req.method!=="GET") return json(res,405,{error:"Method not allowed"});
  try {
    const sql=sqlClient();
    const counts=await sql`SELECT status,COUNT(*)::int AS count FROM bookings GROUP BY status`;
    const bookings=await sql`SELECT id,booking_code,full_name,email,phone,city,education,current_status,preferred_language,knowledge_level,goals,start_at,status,payment_reference,meet_link,created_at FROM bookings ORDER BY start_at DESC LIMIT 200`;
    return json(res,200,{counts,bookings,settings:{upi_id:process.env.UPI_ID||"",payee_name:process.env.UPI_PAYEE_NAME||"Vali"}});
  } catch(e) { return json(res,500,{error:"Could not load dashboard"}); }
}
