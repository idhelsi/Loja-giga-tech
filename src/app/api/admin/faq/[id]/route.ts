import {NextResponse} from 'next/server';
import {prisma,hasDatabase} from '@/lib/db';
import {isAdmin,unauthorized} from '@/lib/auth';
import {dbMissing,fail,invalid,checkOrigin} from '@/lib/api';
import {faqPatchSchema} from '@/lib/validation';
import {faqDto,faqSelect} from '@/lib/services/support';

// Editar/ativar/desativar/ordenar e excluir pergunta frequente.
// Somente admin. Excluir não apaga conversas: a origem fica no snapshot.
export async function PATCH(req:Request,{params}:{params:Promise<{id:string}>}){
 if(!isAdmin(req))return unauthorized();
 const o=checkOrigin(req);if(o)return o;
 if(!hasDatabase())return dbMissing();
 const p=faqPatchSchema.safeParse(await req.json().catch(()=>null));
 if(!p.success)return invalid('Confira pergunta, resposta, ordem e status.');
 const {id}=await params;
 const row=await prisma.faq.update({where:{id},data:p.data,select:faqSelect}).catch(()=>null);
 if(!row)return fail('NOT_FOUND','Pergunta não encontrada',404);
 return NextResponse.json(faqDto(row,true));
}

export async function DELETE(req:Request,{params}:{params:Promise<{id:string}>}){
 if(!isAdmin(req))return unauthorized();
 const o=checkOrigin(req);if(o)return o;
 if(!hasDatabase())return dbMissing();
 const {id}=await params;
 const row=await prisma.faq.delete({where:{id},select:{id:true}}).catch(()=>null);
 if(!row)return fail('NOT_FOUND','Pergunta não encontrada',404);
 return NextResponse.json({ok:true});
}
