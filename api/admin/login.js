import { body, json, clean } from "../../lib/db.js";
import { makeCookie, clearCookie } from "../../lib/auth.js";
export default function handler(req,res) {
  if (req.method === "DELETE") {
    res.setHeader("Set-Cookie", clearCookie()); return json(res,200,{ok:true});
  }
  if (req.method !== "POST") return json(res,405,{error:"Method not allowed"});
  const b=body(req);
  if (!process.env.ADMIN_PASSWORD || !process.env.SESSION_SECRET) return json(res,503,{error:"Admin authentication is not configured"});
  const supplied=clean(b.password,300);
  if (supplied.length !== process.env.ADMIN_PASSWORD.length ||
      !Buffer.from(supplied).equals(Buffer.from(process.env.ADMIN_PASSWORD))) return json(res,401,{error:"Incorrect password"});
  res.setHeader("Set-Cookie",makeCookie()); return json(res,200,{ok:true});
}
