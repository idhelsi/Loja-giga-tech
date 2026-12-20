import {NextResponse} from 'next/server';
import {fail,dbMissing,invalid,checkOrigin} from '@/lib/api';
import {prisma,hasDatabase} from '@/lib/db';
import {isAdmin,unauthorized} from '@/lib/auth';
import {supportReplySchema,supportStatusPatchSchema} from '@/lib/validation';

// Admin responde na conversa do chat (POST) ou marca respondida/reabre
// (PATCH). Só com ADMIN_TOKEN. Responder marca a conversa como ANSWERED.
export async function POST(req:Request,{params}:{params:Promise<{id:string}>}){
 if(!isAdmin(req))return unauthorized();
 const o=checkOrigin(req);if(o)return o;
 if(!hasDatabase())return dbMissing();
 const p=supportReplySchema.safeParse(await req.json().catch(()=>null));
 if(!p.success)return invalid('Escreva a resposta.');
 const {id}=await params;
 const thread=await prisma.supportMessage.findUnique({where:{id},select:{id:true}});
 if(!thread)return fail('NOT_FOUND','Conversa não encontrada',404);
 const reply=await prisma.supportReply.create({data:{threadId:id,author:'ADMIN',body:p.data.message},
  select:{id:true,author:true,body:true,createdAt:true}});
 await prisma.supportMessage.update({where:{id},data:{status:'ANSWERED'}});
 return NextResponse.json({...reply,createdAt:reply.createdAt.toISOString()},{status:201});
}

export async function PATCH(req:Request,{params}:{params:Promise<{id:string}>}){
 if(!isAdmin(req))return unauthorized();
 const o=checkOrigin(req);if(o)return o;
 if(!hasDatabase())return dbMissing();
 const p=supportStatusPatchSchema.safeParse(await req.json().catch(()=>null));
 if(!p.success)return invalid('Informe status: OPEN ou ANSWERED');
 const {id}=await params;
 try{
  const row=await prisma.supportMessage.update({where:{id},data:{status:p.data.status},
   select:{id:true,message:true,status:true,faqQuestion:true,createdAt:true,updatedAt:true}});
  return NextResponse.json(row);
 }catch{return fail('NOT_FOUND','Conversa não encontrada',404)}
}
