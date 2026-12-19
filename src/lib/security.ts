import 'server-only'; import crypto from 'node:crypto'; import {cookies} from 'next/headers'; import {prisma,hasDatabase} from './db';
export async function hashPassword(p:string){const salt=crypto.randomBytes(16);const hash=await new Promise<Buffer>((res,rej)=>crypto.scrypt(p,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024},(e,k)=>e?rej(e):res(k)));return `scrypt$32768$8$1$${salt.toString('base64url')}$${hash.toString('base64url')}`}
export async function verifyPassword(p:string,stored?:string|null){if(!stored)return false;const [alg,N,r,pp,salt,hash]=stored.split('$');if(alg!=='scrypt')return false;const expected=Buffer.from(hash,'base64url');const actual=await new Promise<Buffer>((res,rej)=>crypto.scrypt(p,Buffer.from(salt,'base64url'),expected.length,{N:+N,r:+r,p:+pp,maxmem:64*1024*1024},(e,k)=>e?rej(e):res(k)));return crypto.timingSafeEqual(actual,expected)}
const secret=()=>{const s=process.env.AUTH_SECRET;if(s)return s;
 if(process.env.NODE_ENV==='production')throw new Error('AUTH_SECRET não configurado');
 return 'dev-only-change-me'};
const b64=(x:Buffer|string)=>Buffer.from(x).toString('base64url');
export function signSession(payload:object){const h=b64(JSON.stringify({alg:'HS256',typ:'JWT'})),b=b64(JSON.stringify(payload));const sig=crypto.createHmac('sha256',secret()).update(`${h}.${b}`).digest('base64url');return `${h}.${b}.${sig}`}
export function verifySession(token?:string){if(!token)return null;try{const [h,b,s]=token.split('.');if(!h||!b||!s)return null;const exp=crypto.createHmac('sha256',secret()).update(`${h}.${b}`).digest('base64url');if(s.length!==exp.length||!crypto.timingSafeEqual(Buffer.from(s),Buffer.from(exp)))return null;try{const p=JSON.parse(Buffer.from(b,'base64url').toString());return p.exp>Date.now()?p:null}catch{return null}}catch{return null}}
export const tokenHash=(t:string)=>crypto.createHash('sha256').update(t).digest('hex');
export async function createSession(customerId:string,role:string){const token=signSession({sub:customerId,role,exp:Date.now()+7*864e5,jti:crypto.randomUUID()});if(hasDatabase())await prisma.session.create({data:{customerId,tokenHash:tokenHash(token),expiresAt:new Date(Date.now()+7*864e5)}});(await cookies()).set('giga_session',token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:7*86400});return token}
export async function currentUser(){const token=(await cookies()).get('giga_session')?.value;const p=verifySession(token);if(!p||!hasDatabase())return null;const session=await prisma.session.findUnique({where:{tokenHash:tokenHash(token!)},include:{customer:true}});if(!session||session.expiresAt<new Date()||!session.customer.active)return null;return session.customer}
const buckets=new Map<string,{n:number;reset:number}>();
export function rateLimit(key:string,limit=10,windowMs=60000){const now=Date.now(),b=buckets.get(key);if(!b||b.reset<now){buckets.set(key,{n:1,reset:now+windowMs});return true}if(b.n>=limit)return false;b.n++;return true}
export const clientKey=(req:Request,scope:string)=>`${scope}:${req.headers.get('x-forwarded-for')?.split(',')[0]||'local'}`;

// Hash válido de senha aleatória descartada: login de e-mail inexistente roda
// o mesmo scrypt de um usuário real (sem vazar existência por timing).
export const DUMMY_PASSWORD_HASH='scrypt$32768$8$1$xXA8VehO75zvH4y3E3idGg$0nC2iUHmF2Sf2pIy67jWjdyfLhgKAsErc2AiUKRSY3beE1TbXKeVRzUC11JgR8pxXlnGGTCsQLpiWqKfOx_KJw';
