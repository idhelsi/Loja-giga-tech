import {NextResponse} from 'next/server';
import {currentUser} from '@/lib/security';
import {addressSchema} from '@/lib/validation';
import {updateAddress,deleteAddress} from '@/lib/services/addresses';
import {fail,invalid,checkOrigin} from '@/lib/api';
export async function PATCH(req:Request,{params}:{params:Promise<{id:string}>}){const o=checkOrigin(req);if(o)return o;
 const u=await currentUser();if(!u)return fail('UNAUTHORIZED','Não autenticado',401);
 const p=addressSchema.safeParse(await req.json().catch(()=>null));
 if(!p.success)return invalid('Endereço inválido',p.error.issues);
 const {id}=await params;const updated=await updateAddress(u.id,id,p.data);
 return updated?NextResponse.json(updated):fail('NOT_FOUND','Endereço não encontrado',404)}
export async function DELETE(req:Request,{params}:{params:Promise<{id:string}>}){const o=checkOrigin(req);if(o)return o;
 const u=await currentUser();if(!u)return fail('UNAUTHORIZED','Não autenticado',401);
 const {id}=await params;
 return await deleteAddress(u.id,id)?NextResponse.json({ok:true}):fail('NOT_FOUND','Endereço não encontrado',404)}
