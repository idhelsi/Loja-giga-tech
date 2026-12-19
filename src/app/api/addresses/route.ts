import {NextResponse} from 'next/server';
import {currentUser} from '@/lib/security';
import {addressSchema} from '@/lib/validation';
import {listAddresses,createAddress} from '@/lib/services/addresses';
import {fail,invalid,checkOrigin} from '@/lib/api';
export async function GET(){const u=await currentUser();
 if(!u)return fail('UNAUTHORIZED','Não autenticado',401);
 return NextResponse.json(await listAddresses(u.id))}
export async function POST(req:Request){const o=checkOrigin(req);if(o)return o;const u=await currentUser();
 if(!u)return fail('UNAUTHORIZED','Não autenticado',401);
 const p=addressSchema.safeParse(await req.json().catch(()=>null));
 if(!p.success)return invalid('Endereço inválido',p.error.issues);
 return NextResponse.json(await createAddress(u.id,p.data),{status:201})}
