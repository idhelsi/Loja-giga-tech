import {NextResponse} from 'next/server';
import {dbMissing,invalid,checkOrigin} from '@/lib/api';
import {hasDatabase} from '@/lib/db';
import {isAdmin,unauthorized} from '@/lib/auth';
import {shippingConfigSchema} from '@/lib/validation';
import {getShippingConfig,saveShippingConfig} from '@/lib/services/shipping-config';

// Configuração do frete (aba "Entrega" do admin). Só com ADMIN_TOKEN,
// igual ao resto do admin. GET devolve a configuração viva (ou os
// valores padrão se ainda não houver linha salva).
export async function GET(req:Request){
 if(!isAdmin(req))return unauthorized();
 return NextResponse.json(await getShippingConfig());
}

export async function PUT(req:Request){
 if(!isAdmin(req))return unauthorized();
 const o=checkOrigin(req);if(o)return o;
 if(!hasDatabase())return dbMissing();
 const parsed=shippingConfigSchema.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return invalid('Configuração de entrega inválida',parsed.error.issues);
 return NextResponse.json(await saveShippingConfig(parsed.data));
}
