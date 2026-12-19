import {NextResponse} from 'next/server';
import {prisma,hasDatabase} from '@/lib/db';
import {identifySchema} from '@/lib/validation';
import {rateLimit,clientKey} from '@/lib/security';
import {fail,invalid,dbMissing,checkOrigin} from '@/lib/api';
// Etapa 1 do dialog: e-mail -> decide login ou cadastro (rate limited).
export async function POST(req:Request){const o=checkOrigin(req);if(o)return o;
 if(!rateLimit(clientKey(req,'identify'),10))return fail('RATE_LIMITED','Muitas tentativas. Aguarde.',429);
 if(!hasDatabase())return dbMissing();
 const p=identifySchema.safeParse(await req.json().catch(()=>null));
 if(!p.success)return invalid('E-mail inválido');
 const user=await prisma.customer.findUnique({where:{email:p.data.email.toLowerCase()},select:{passwordHash:true}});
 return NextResponse.json({exists:Boolean(user?.passwordHash),guest:Boolean(user&&!user.passwordHash)});
}
