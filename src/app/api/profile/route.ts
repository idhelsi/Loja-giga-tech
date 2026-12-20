import {NextResponse} from 'next/server';
import {fail,invalid,dbMissing,checkOrigin} from '@/lib/api';
import {prisma,hasDatabase} from '@/lib/db';
import {currentUser} from '@/lib/security';
import {profileSchema} from '@/lib/validation';
export async function PATCH(req:Request){
 const o=checkOrigin(req); if(o) return o;
 if(!hasDatabase()) return dbMissing();
 const u=await currentUser(); if(!u) return fail('UNAUTHORIZED','Não autenticado',401);
 const body=await req.json().catch(()=>null);
 const v=profileSchema.safeParse(body); if(!v.success) return invalid('Perfil inválido',v.error.issues);
 const updated=await prisma.customer.update({where:{id:u.id},data:{name:v.data.name,...(v.data.phone!==undefined?{phone:v.data.phone||null}:{}),avatarUrl:v.data.avatarUrl||null},select:{id:true,name:true,email:true,phone:true,avatarUrl:true,role:true}});
 return NextResponse.json(updated);
}
