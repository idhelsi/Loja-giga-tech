import 'server-only';
import {prisma,hasDatabase} from '../db';
import {createCharge} from '../payments';
import {cancelPendingOrder,expireStalePendingOrders} from '../orders';
import {createAddress} from './addresses';
import type {CheckoutInput} from '../validation';
import type {Prisma} from '@prisma/client';
import crypto from 'node:crypto';

export class CheckoutError extends Error{constructor(message:string,public status=400){super(message)}}

// Service de checkout: rota só valida e chama. Preço/estoque conferidos no
// servidor, baixa em transação, snapshot de item/endereço congelado no pedido.
export async function checkout(d:CheckoutInput,user:{id:string;email:string}|null){
 const code='GT'+crypto.randomBytes(9).toString('hex').toUpperCase();
 if(!hasDatabase())throw new CheckoutError('Banco de dados indisponível',503);
 await expireStalePendingOrders().catch(()=>{});
 const order=await prisma.$transaction(async (tx:Prisma.TransactionClient)=>{
  let customer=user?await tx.customer.findUnique({where:{id:user.id}}):null;
  if(!customer){const existing=await tx.customer.findUnique({where:{email:d.email.toLowerCase()}});
   if(existing?.passwordHash)throw new CheckoutError('Faça login para usar este e-mail');
   customer=existing||await tx.customer.create({data:{name:d.name,email:d.email.toLowerCase()}})}
  const lines=[];let totalCents=0;
  for(const item of d.items){
   const p=await tx.product.findFirst({where:{OR:[{id:item.productId},...(item.slug?[{slug:item.slug}]:[])],status:'ACTIVE'}});
   if(!p)throw new CheckoutError('Produto indisponível');
   const upd=await tx.product.updateMany({where:{id:p.id,stock:{gte:item.qty}},data:{stock:{decrement:item.qty}}});
   if(!upd.count)throw new CheckoutError(`Estoque insuficiente: ${p.name}`);
   lines.push({productId:p.id,productName:p.name,unitPriceCents:p.priceCents,quantity:item.qty,totalCents:p.priceCents*item.qty});
   totalCents+=p.priceCents*item.qty;
  }
  const a=d.address;
  return tx.order.create({data:{code,customerId:customer.id,subtotalCents:totalCents,totalCents,
   customerName:d.name,customerEmail:d.email.toLowerCase(),
   shipRecipient:a?.recipient,shipZip:a?.zip,shipStreet:a?.street,shipNumber:a?.number,
   shipComplement:a?.complement,shipDistrict:a?.district,shipCity:a?.city,shipState:a?.state,
   // Colunas legadas reaproveitadas sem migration: characterName guarda o
   // telefone/WhatsApp e serverName a forma de entrega; as APIs expõem
   // como phone/deliveryMethod e faction fica vazia (nada de jogo na Giga).
   characterName:d.phone,serverName:d.deliveryMethod,faction:'',notes:d.notes,
   items:{create:lines}},include:{items:true}});
 });
 if(user&&d.address&&d.saveAddress)await createAddress(user.id,d.address).catch(()=>{});
 const items=order.items.map((i:{productName:string;quantity:number;unitPriceCents:number})=>({name:i.productName,qty:i.quantity,price:i.unitPriceCents/100}));
 const total=order.totalCents/100;
 let charge;
 try{charge=await createCharge(d.provider,{code,email:d.email,total,items})}
 catch{await cancelPendingOrder(order.id).catch(()=>{});
  throw new CheckoutError('Não foi possível criar a cobrança; pedido cancelado e estoque devolvido. Tente de novo.',502)}
 await prisma.payment.create({data:{orderId:order.id,
  provider:charge.provider==='mercado_pago'?'MERCADO_PAGO':charge.provider==='inter'?'INTER':'DEMO',
  method:d.provider==='mercado_pago'?'checkout_pro':'pix',
  status:charge.provider==='demo'?'DEMO_PENDING':'PENDING',amountCents:order.totalCents,
  externalId:charge.externalId||charge.txid,preferenceId:charge.preferenceId,
  checkoutUrl:charge.checkoutUrl,pixCopyPaste:charge.pixCopyPaste,rawPayload:charge.raw as never}});
 if(user){const cart=await prisma.cart.findUnique({where:{customerId:user.id}});
  if(cart)await prisma.cartItem.deleteMany({where:{cartId:cart.id}})}
 return {...charge,orderId:code,total,persisted:true};
}
