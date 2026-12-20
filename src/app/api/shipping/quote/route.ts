import {NextResponse} from 'next/server';
import {fail,invalid,checkOrigin} from '@/lib/api';
import {prisma,hasDatabase} from '@/lib/db';
import {rateLimit,clientKey} from '@/lib/security';
import {shippingQuoteSchema} from '@/lib/validation';
import {quoteShipping,DEFAULT_WEIGHT_GRAMS} from '@/lib/shipping';
import {getShippingConfig} from '@/lib/services/shipping-config';

// Cotação de frete para a página do produto e o checkout.
// Com itens, peso e subtotal reais vêm do banco (nunca do navegador);
// com peso direto, usa o peso informado (demo/sem banco). A resposta é
// só exibição: no fechamento o checkout recalcula tudo de novo.
export async function POST(req:Request){
 const o=checkOrigin(req);if(o)return o;
 if(!rateLimit(clientKey(req,'shipping-quote'),30))return fail('RATE_LIMITED','Muitas cotações seguidas. Aguarde um minuto.',429);
 const parsed=shippingQuoteSchema.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return invalid('Cotação inválida',parsed.error.issues);
 const d=parsed.data;
 let weightGrams=d.weightGrams??DEFAULT_WEIGHT_GRAMS;
 let subtotalCents=d.subtotalCents;
 if(d.items){
  if(!hasDatabase()){
   if(!d.weightGrams)return fail('DB_NOT_CONFIGURED','Banco de dados indisponível para cotar pelos itens',503);
  }else{
   weightGrams=0;subtotalCents=0;
   for(const item of d.items){
    const p=await prisma.product.findFirst({
     where:{OR:[
      ...(item.productId?[{id:item.productId}]:[]),
      ...(item.slug?[{slug:item.slug}]:[]),
     ],status:'ACTIVE'},
     select:{priceCents:true,weightGrams:true},
    });
    if(!p)return fail('PRODUCT_UNAVAILABLE','Produto indisponível para cotação',400);
    weightGrams+=(p.weightGrams>0?p.weightGrams:DEFAULT_WEIGHT_GRAMS)*item.qty;
    subtotalCents+=p.priceCents*item.qty;
   }
  }
 }
 const config=await getShippingConfig();
 const quote=quoteShipping(d.zip,weightGrams,config,subtotalCents);
 return NextResponse.json({
  ...quote,
  subtotalCents:subtotalCents??null,
  freeShippingAboveCents:config.freeShippingAboveCents,
  pickupEnabled:config.pickupEnabled,
 });
}
