import 'server-only';
import {prisma,hasDatabase} from '../db';
import {DEFAULT_SHIPPING_CONFIG,type ShippingConfigData} from '../shipping';
import {shippingConfigSchema,type ShippingConfigInput} from '../validation';
import type {Prisma} from '@prisma/client';

// Configuração viva do frete: linha única ShippingConfig id="default".
// Se o banco não estiver configurado, a linha não existir ou o JSON
// estiver inválido, a loja usa os valores padrão de src/lib/shipping.ts
// (nunca quebra a venda por causa da configuração).

type DbClient=Prisma.TransactionClient|typeof prisma;

function parseRow(row:{
 pickupEnabled:boolean;freeShippingAboveCents:number;expressPercent:number;zones:unknown;
}|null):ShippingConfigData{
 if(!row)return DEFAULT_SHIPPING_CONFIG;
 const parsed=shippingConfigSchema.safeParse({
  pickupEnabled:row.pickupEnabled,
  freeShippingAboveCents:row.freeShippingAboveCents,
  expressPercent:row.expressPercent,
  zones:row.zones,
 });
 return parsed.success?parsed.data:DEFAULT_SHIPPING_CONFIG;
}

export async function getShippingConfig(client:DbClient=prisma):Promise<ShippingConfigData>{
 if(!hasDatabase())return DEFAULT_SHIPPING_CONFIG;
 try{
  const row=await client.shippingConfig.findUnique({where:{id:'default'}});
  return parseRow(row);
 }catch{return DEFAULT_SHIPPING_CONFIG}
}

export async function saveShippingConfig(input:ShippingConfigInput):Promise<ShippingConfigData>{
 const row=await prisma.shippingConfig.upsert({
  where:{id:'default'},
  update:{
   pickupEnabled:input.pickupEnabled,
   freeShippingAboveCents:input.freeShippingAboveCents,
   expressPercent:input.expressPercent,
   zones:input.zones as Prisma.InputJsonValue,
  },
  create:{
   id:'default',
   pickupEnabled:input.pickupEnabled,
   freeShippingAboveCents:input.freeShippingAboveCents,
   expressPercent:input.expressPercent,
   zones:input.zones as Prisma.InputJsonValue,
  },
 });
 return parseRow(row);
}
