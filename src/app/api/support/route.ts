import {NextResponse} from 'next/server';
import {prisma,hasDatabase} from '@/lib/db';
import {supportSchema} from '@/lib/validation';
import {rateLimit,clientKey,currentUser} from '@/lib/security';
import {fail,invalid,dbMissing,checkOrigin,unauthorized} from '@/lib/api';
import {supportThreadDto,supportThreadSelect} from '@/lib/services/support';

// Conversas do cliente logado. Sem login não há chat nem formulário de
// nome/contato: primeiro a pessoa lê as perguntas frequentes em /duvidas.
export async function GET(req:Request){
 if(!rateLimit(clientKey(req,'support-list'),120,60000))
  return fail('RATE_LIMITED','Muitas consultas. Aguarde um pouco.',429);
 if(!hasDatabase())return dbMissing();
 const user=await currentUser();
 if(!user)return unauthorized();
 const rows=await prisma.supportMessage.findMany({
  where:{customerId:user.id},
  orderBy:{updatedAt:'desc'},
  take:50,
  select:supportThreadSelect,
 });
 return NextResponse.json(rows.map(supportThreadDto));
}

export async function POST(req:Request){
 const o=checkOrigin(req);if(o)return o;
 if(!hasDatabase())return dbMissing();
 const user=await currentUser();
 if(!user)return unauthorized();
 if(!rateLimit(clientKey(req,'support'),5,10*60000)||
    !rateLimit(`support-customer:${user.id}`,5,10*60000))
  return fail('RATE_LIMITED','Muitas conversas novas. Aguarde alguns minutos e tente de novo.',429);
 const parsed=supportSchema.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return invalid('Escreva sua dúvida para a loja.');
 let faq:null|{id:string;question:string}=null;
 if(parsed.data.faqId){
  faq=await prisma.faq.findFirst({
   where:{id:parsed.data.faqId,active:true},
   select:{id:true,question:true},
  });
  if(!faq)return invalid('Pergunta de origem inválida.');
 }
 const row=await prisma.supportMessage.create({
  data:{
   customerId:user.id,
   faqId:faq?.id||null,
   faqQuestion:faq?.question||null,
   name:user.name,
   contact:user.email,
   message:parsed.data.message,
  },
  select:supportThreadSelect,
 });
 return NextResponse.json({ok:true,thread:supportThreadDto(row)},{status:201});
}
