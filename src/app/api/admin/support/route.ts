import {NextResponse} from 'next/server';
import {prisma,hasDatabase} from '@/lib/db';
import {isAdmin,unauthorized} from '@/lib/auth';
import {dbMissing} from '@/lib/api';

// Conversas no admin: abertas primeiro, atividade recente no topo.
// Mostra o cliente da conta (ou o legado de visitante) e a pergunta
// frequente de origem, quando a conversa nasceu de uma FAQ.
export async function GET(req:Request){
 if(!isAdmin(req))return unauthorized();
 if(!hasDatabase())return dbMissing();
 const rows=await prisma.supportMessage.findMany({
  orderBy:[{status:'asc'},{updatedAt:'desc'}],take:100,
  select:{
   id:true,name:true,contact:true,message:true,status:true,
   faqId:true,faqQuestion:true,
   faq:{select:{id:true,question:true}},
   customer:{select:{id:true,name:true,email:true}},
   createdAt:true,updatedAt:true,
   replies:{orderBy:{createdAt:'asc'},select:{id:true,author:true,body:true,createdAt:true}},
  },
 });
 return NextResponse.json(rows.map(r=>({
  id:r.id,
  name:r.customer?.name||r.name||'Cliente',
  contact:r.customer?.email||r.contact||'',
  customer:r.customer,
  legacyVisitor:!r.customer,
  message:r.message,
  status:r.status,
  faqId:r.faqId,
  faqQuestion:r.faqQuestion||r.faq?.question||null,
  createdAt:r.createdAt.toISOString(),
  updatedAt:r.updatedAt.toISOString(),
  replies:r.replies.map(x=>({...x,createdAt:x.createdAt.toISOString()})),
 })));
}
