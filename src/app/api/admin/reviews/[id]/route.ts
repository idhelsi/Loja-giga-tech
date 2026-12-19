import {NextResponse} from 'next/server';import {dbMissing,invalid} from '@/lib/api';import {prisma,hasDatabase} from '@/lib/db';import {isAdmin,unauthorized} from '@/lib/auth';import {reviewPatchSchema} from '@/lib/validation';
export async function PATCH(req:Request,{params}:{params:Promise<{id:string}>}){if(!isAdmin(req))return unauthorized();if(!hasDatabase())return dbMissing();
 const p=reviewPatchSchema.safeParse(await req.json().catch(()=>null));if(!p.success)return invalid('Dados inválidos');
 const {id}=await params;const row=await prisma.review.update({where:{id},data:{approved:p.data.approved}}).catch(()=>null);
 return row?NextResponse.json({ok:true,approved:row.approved}):invalid('Avaliação não encontrada')}
export async function DELETE(req:Request,{params}:{params:Promise<{id:string}>}){if(!isAdmin(req))return unauthorized();if(!hasDatabase())return dbMissing();
 const {id}=await params;await prisma.review.delete({where:{id}}).catch(()=>null);return NextResponse.json({ok:true})}
