import { json } from "../lib/db.js";
export default function handler(req,res) {
  if(req.method!=="GET") return json(res,405,{error:"Method not allowed"});
  const upi_id=process.env.UPI_ID||"";
  return json(res,200,{upi_id,payee_name:process.env.UPI_PAYEE_NAME||"Vali",amount_inr:249,payment_configured:Boolean(upi_id)});
}
