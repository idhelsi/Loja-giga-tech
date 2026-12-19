import {NextResponse} from 'next/server';import {fail} from '@/lib/api';import {currentUser} from '@/lib/security';
export async function GET(){const u=await currentUser();return u?NextResponse.json({id:u.id,name:u.name,email:u.email,phone:u.phone,avatarUrl:u.avatarUrl,role:u.role}):fail('UNAUTHORIZED','Não autenticado',401)}
