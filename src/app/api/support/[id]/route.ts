import {NextResponse} from 'next/server';
import {prisma,hasDatabase} from '@/lib/db';
import {supportReplySchema} from '@/lib/validation';
import {rateLimit,clientKey,currentUser} from '@/lib/security';
import {fail,invalid,dbMissing,checkOrigin,unauthorized} from '@/lib/api';
import {supportThreadDto,supportThreadSelect} from '@/lib/services/support';

// Uma conversa da conta: lê (polling) e continua somente se o cliente
// logado for o dono. Conversa de outro cliente responde 404, sem vazar
// existência nem dados.
async function ownThread(id:string,customerId:string){
 return prisma.supportMessage.findFirst({
  where:{id,customerId},
  select:supportThreadSelect,
 });
}

export async function GET(req:Request,{params}:{params:Promise<{id:string}>}){
 if(!rateLimit(clientKey(req,'support-poll'),240,60000))
  return fail('RATE_LIMITED','Muitas consultas. Aguarde um pouco.',429);
 if(!hasDatabase())return dbMissing();
 const user=await currentUser();
 if(!user)return unauthorized();
 const row=await ownThread((await params).id,user.id);
 if(!row)return fail('NOT_FOUND','Conversa não encontrada',404);
 return NextResponse.json(supportThreadDto(row));
}

export async function POST(req:Request,{params}:{params:Promise<{id:string}>}){
 const o=checkOrigin(req);if(o)return o;
 if(!hasDatabase())return dbMissing();
 const user=await currentUser();
 if(!user)return unauthorized();
 if(!rateLimit(clientKey(req,'support-reply'),30,10*60000)||
    !rateLimit(`support-reply-customer:${user.id}`,30,10*60000))
  return fail('RATE_LIMITED','Muitas mensagens. Aguarde alguns minutos.',429);
 const {id}=await params;
 const row=await ownThread(id,user.id);
 if(!row)return fail('NOT_FOUND','Conversa não encontrada',404);
 const parsed=supportReplySchema.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return invalid('Escreva uma mensagem.');
 const reply=await prisma.supportReply.create({
  data:{threadId:id,author:'CUSTOMER',body:parsed.data.message},
  select:{id:true,author:true,body:true,createdAt:true},
 });
 await prisma.supportMessage.update({where:{id},data:{status:'OPEN'}});
 return NextResponse.json(
  {...reply,createdAt:reply.createdAt.toISOString()},
  {status:201},
 );
}
