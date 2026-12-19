import { sqlClient, json, body, clean } from "../lib/db.js";
export default async function handler(req,res) {
  if(req.method!=="POST") return json(res,405,{error:"Method not allowed"});
  const b=body(req);
  if(b.website) return json(res,400,{error:"Unable to process request"});
  const code=clean(b.booking_code,40).toUpperCase(), email=clean(b.email,180).toLowerCase(), reference=clean(b.payment_reference,100);
  if(!/^VALI-[A-F0-9]{8}$/.test(code)||!email.includes("@")||reference.length<5) return json(res,400,{error:"Enter booking code, registered email and UPI transaction reference"});
  try {
    const sql=sqlClient();
    const rows=await sql`UPDATE bookings SET payment_reference=${reference},status='payment_submitted',updated_at=now() WHERE booking_code=${code} AND lower(email)=${email} AND status='pending_payment' AND created_at>now()-interval '30 minutes' RETURNING booking_code,start_at,status`;
    if(!rows.length) return json(res,404,{error:"Booking not found, expired or already submitted"});
    return json(res,200,{booking:rows[0],message:"Payment reference submitted. Your appointment will be confirmed after manual verification."});
  } catch(e) { return json(res,500,{error:"Could not submit payment reference"}); }
}
