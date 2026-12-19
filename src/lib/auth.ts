import 'server-only';
import crypto from 'node:crypto';
export {unauthorized} from './api';
const fails=new Map<string,{n:number;reset:number}>();
export function isAdmin(req:Request){
 const t=process.env.ADMIN_TOKEN; if(!t) return false;
 const ip=req.headers.get('x-forwarded-for')?.split(',')[0]||'local';
 const now=Date.now(); const b=fails.get(ip);
 if(b&&b.reset>now&&b.n>=10) return false;
 const given=req.headers.get('authorization')||'';
 const expected=`Bearer ${t}`;
 const ok=given.length===expected.length&&crypto.timingSafeEqual(Buffer.from(given),Buffer.from(expected));
 if(!ok){ if(!b||b.reset<now) fails.set(ip,{n:1,reset:now+60000}); else b.n++; }
 return ok;
}
