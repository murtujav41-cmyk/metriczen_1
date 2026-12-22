import crypto from "node:crypto";
import { sqlClient, json, body, clean } from "../lib/db.js";
import { validSlot } from "../lib/slots.js";
export default async function handler(req,res) {
  if(req.method!=="POST") return json(res,405,{error:"Method not allowed"});
  const b=body(req);
  if(b.website) return json(res,400,{error:"Unable to process request"});
  const full_name=clean(b.full_name,100), email=clean(b.email,180).toLowerCase();
  const phone=clean(b.phone,30).replace(/\D/g,""), start_at=clean(b.start_at,50);
  const city=clean(b.city,100), education=clean(b.education,120), current_status=clean(b.current_status,60);
  const preferred_language=["Telugu","Hindi","English"].includes(b.preferred_language)?b.preferred_language:"Telugu";
  const knowledge_level=clean(b.knowledge_level,80), goals=clean(b.goals,1000);
  const junkPhones=new Set(["0000000000","1111111111","2222222222","3333333333","4444444444","5555555555","6666666666","7777777777","8888888888","9999999999","0123456789","1234567890","9876543210","9999999990"]);\n  if(!full_name||!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)||! /^[6-9][0-9]{9}$/.test(phone)||junkPhones.has(phone)||!validSlot(start_at)) return json(res,400,{error:"Enter a valid 10-digit Indian mobile number, valid email and future weekend slot"});
  if(!b.consent) return json(res,400,{error:"Please agree to the session and privacy terms"});
  if(!process.env.UPI_ID) return json(res,503,{error:"Bookings are temporarily closed while payment setup is completed"});
  const booking_code="VALI-"+crypto.randomBytes(4).toString("hex").toUpperCase();
  try {
    const sql=sqlClient();
    await sql`UPDATE bookings SET status='expired',updated_at=now() WHERE status='pending_payment' AND created_at < now()-interval '30 minutes'`;
    const rows=await sql`INSERT INTO bookings (booking_code,full_name,email,phone,city,education,current_status,preferred_language,knowledge_level,goals,start_at) VALUES (${booking_code},${full_name},${email},${phone},${city},${education},${current_status},${preferred_language},${knowledge_level},${goals},${start_at}) RETURNING booking_code,start_at,status`;
    return json(res,201,{booking:rows[0],message:"Your slot is held for 30 minutes. Complete the ₹249 UPI payment and submit the transaction reference."});
  } catch(e) {
    if(String(e.message).includes("unique")) return json(res,409,{error:"This slot is no longer available, or this phone/email has already booked"});
    return json(res,500,{error:"Could not save booking"});
  }
}
