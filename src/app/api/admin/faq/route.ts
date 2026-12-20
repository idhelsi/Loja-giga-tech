import crypto from 'node:crypto';
import {NextResponse} from 'next/server';
import {prisma,hasDatabase} from '@/lib/db';
import {isAdmin,unauthorized} from '@/lib/auth';
import {dbMissing,invalid,checkOrigin} from '@/lib/api';
import {faqSchema} from '@/lib/validation';
import {faqDto,faqSelect,faqSlug} from '@/lib/services/support';

// Perguntas frequentes no admin: lista todas (ativas e inativas) e cria
// novas. Escrita somente com ADMIN_TOKEN.
export async function GET(req:Request){
 if(!isAdmin(req))return unauthorized();
 if(!hasDatabase())return dbMissing();
 const rows=await prisma.faq.findMany({
  orderBy:[{sortOrder:'asc'},{createdAt:'asc'}],
  select:faqSelect,
 });
 return NextResponse.json(rows.map(r=>faqDto(r,true)));
}

export async function POST(req:Request){
 if(!isAdmin(req))return unauthorized();
 const o=checkOrigin(req);if(o)return o;
 if(!hasDatabase())return dbMissing();
 const p=faqSchema.safeParse(await req.json().catch(()=>null));
 if(!p.success)return invalid('Confira pergunta, resposta, ordem e status.');
 const base=faqSlug(p.data.question);
 let slug=base;
 if(await prisma.faq.findUnique({where:{slug},select:{id:true}}))
  slug=`${base}-${crypto.randomBytes(3).toString('hex')}`;
 const row=await prisma.faq.create({data:{...p.data,slug},select:faqSelect});
 return NextResponse.json(faqDto(row,true),{status:201});
}
