import 'server-only';
import {prisma,hasDatabase} from '../db';
import {createCharge,paymentProviderConfigured,safePaymentPayload,type Charge} from '../payments';
import {cancelPendingOrder,expireStalePendingOrders} from '../orders';
import {createAddress} from './addresses';
import {quoteShipping,SHIPPING_OPTION_LABELS,DEFAULT_WEIGHT_GRAMS} from '../shipping';
import {getShippingConfig} from './shipping-config';
import {getPixDiscountPercent} from './store-config';
import {pixDiscountCents} from '../pix-discount';
import type {CheckoutInput} from '../validation';
import type {Prisma} from '@prisma/client';
import crypto from 'node:crypto';

export class CheckoutError extends Error{constructor(message:string,public status=400){super(message)}}

const PAYMENT_UNAVAILABLE_MESSAGE='O pagamento online ainda não está liberado. Finalize sua compra pelo WhatsApp da loja.';
const PAYMENT_FAILED_MESSAGE='Não foi possível iniciar o pagamento agora. Tente de novo em instantes.';

// Barreira antes de qualquer escrita: sem pagamento real configurado em
// produção, nenhum pedido é criado, nenhum estoque baixa e nenhum dado
// pessoal novo é gravado.
function assertPaymentAvailable(provider:'mercado_pago'|'inter'){
 if(!paymentProviderConfigured(provider))throw new CheckoutError(PAYMENT_UNAVAILABLE_MESSAGE,503);
}

// Resposta mínima ao navegador: nada de ecoar nome/e-mail/telefone/endereço
// nem ids internos do provedor de volta para o cliente.
function checkoutResponse(charge:Charge,code:string,total:number){
 return {orderId:code,status:charge.status,total,provider:charge.provider,
  ...(charge.checkoutUrl?{checkoutUrl:charge.checkoutUrl}:{}),
  ...(charge.pixCopyPaste?{pixCopyPaste:charge.pixCopyPaste}:{}),
  message:charge.message};
}

// Service de checkout: rota só valida e chama. Preço/estoque conferidos no
// servidor, baixa em transação, snapshot de item/endereço congelado no pedido.
// FRETE: recalculado aqui pela tabela própria (src/lib/shipping.ts) com o
// peso real gravado em cada produto e a opção escolhida — nenhum valor de
// frete vindo do navegador é lido. Retirada = 0 e não exige endereço.
export async function checkout(d:CheckoutInput,user:{id:string;email:string}|null){
 assertPaymentAvailable(d.provider);
 const code='GT'+crypto.randomBytes(9).toString('hex').toUpperCase();
 if(!hasDatabase())throw new CheckoutError('Banco de dados indisponível',503);
 await expireStalePendingOrders().catch(()=>{});
 const pickup=d.shippingOption==='pickup';
 // Inter é só Pix (o schema já recusa cartão); aqui fica a trava do servidor.
 const paymentMethod=d.provider==='inter'?'pix':d.paymentMethod;
 if(!pickup&&!d.address)throw new CheckoutError('Preencha o endereço de entrega (com CEP) ou escolha retirada na loja');
 const order=await prisma.$transaction(async (tx:Prisma.TransactionClient)=>{
  let customer=user?await tx.customer.findUnique({where:{id:user.id}}):null;
  if(!customer){const existing=await tx.customer.findUnique({where:{email:d.email.toLowerCase()}});
   if(existing?.passwordHash)throw new CheckoutError('Faça login para usar este e-mail');
   customer=existing||await tx.customer.create({data:{name:d.name,email:d.email.toLowerCase()}})}
  const lines=[];let subtotalCents=0;let totalWeightGrams=0;
  for(const item of d.items){
   const p=await tx.product.findFirst({where:{OR:[{id:item.productId},...(item.slug?[{slug:item.slug}]:[])],status:'ACTIVE'}});
   if(!p)throw new CheckoutError('Produto indisponível');
   const upd=await tx.product.updateMany({where:{id:p.id,stock:{gte:item.qty}},data:{stock:{decrement:item.qty}}});
   if(!upd.count)throw new CheckoutError(`Estoque insuficiente: ${p.name}`);
   const unitWeightGrams=p.weightGrams>0?p.weightGrams:DEFAULT_WEIGHT_GRAMS;
   lines.push({productId:p.id,productName:p.name,unitPriceCents:p.priceCents,quantity:item.qty,unitWeightGrams,totalCents:p.priceCents*item.qty});
   subtotalCents+=p.priceCents*item.qty;
   totalWeightGrams+=unitWeightGrams*item.qty;
  }
  const a=pickup?undefined:d.address;
  // Configuração viva do banco (aba Entrega do admin) + subtotal real:
  // é aqui que frete grátis, zona desligada e retirada desligada valem.
  const shippingConfig=await getShippingConfig(tx);
  const quote=quoteShipping(a?.zip,totalWeightGrams,shippingConfig,subtotalCents);
  const chosen=quote.options.find(o=>o.id===d.shippingOption);
  if(!chosen){
   if(pickup)throw new CheckoutError('Retirada na loja está indisponível no momento. Escolha uma opção de entrega.');
   if(!quote.zone)throw new CheckoutError('CEP inválido para calcular o frete. Confira o CEP ou escolha retirada na loja.');
   throw new CheckoutError('Entrega indisponível para este CEP no momento. Escolha retirada na loja ou fale com a gente no WhatsApp.');
  }
  const shippingCents=chosen.cents;
  // Desconto Pix: % lido do banco DENTRO da transação (vale o vigente no
  // fechamento, nunca um % vindo do navegador) e só sobre os produtos —
  // o frete entra cheio. Frete grátis acima já foi decidido sobre o
  // subtotal cheio (quoteShipping recebeu subtotalCents sem desconto).
  const pixPercent=await getPixDiscountPercent(tx);
  const discountCents=pixDiscountCents(subtotalCents,pixPercent,paymentMethod);
  const pixDiscountPercent=paymentMethod==='pix'?pixPercent:0;
  const totalCents=subtotalCents-discountCents+shippingCents;
  const deliveryLabel=SHIPPING_OPTION_LABELS[d.shippingOption];
  return tx.order.create({data:{code,customerId:customer.id,subtotalCents,discountCents,pixDiscountPercent,shippingCents,
   shippingMethod:d.shippingOption,shippingZone:quote.zone,shippingEta:chosen.etaLabel,
   shippingWeightGrams:totalWeightGrams,totalCents,
   customerName:d.name,customerEmail:d.email.toLowerCase(),
   shipRecipient:a?.recipient,shipZip:a?.zip,shipStreet:a?.street,shipNumber:a?.number,
   shipComplement:a?.complement,shipDistrict:a?.district,shipCity:a?.city,shipState:a?.state,
   // Colunas legadas reaproveitadas sem migration: characterName guarda o
   // telefone/WhatsApp e serverName a forma de entrega; as APIs expõem
   // como phone/deliveryMethod e faction fica vazia (nada de jogo na Giga).
   characterName:d.phone,serverName:deliveryLabel,faction:'',notes:d.notes,
   items:{create:lines}},include:{items:true}});
 });
 if(user&&d.address&&d.saveAddress&&!pickup)await createAddress(user.id,d.address).catch(()=>{});
 const items=order.items.map((i:{productName:string;quantity:number;unitPriceCents:number})=>({name:i.productName,qty:i.quantity,price:i.unitPriceCents/100}));
 // O desconto Pix entra como item negativo e o frete como item positivo
 // (Mercado Pago soma os itens): produtos - desconto + frete = total do
 // pedido. No Inter o valor cobrado já é esse total.
 if(order.discountCents>0)items.push({name:`Desconto Pix (-${order.pixDiscountPercent}%)`,qty:1,price:-order.discountCents/100});
 if(order.shippingCents>0)items.push({name:`Frete — ${SHIPPING_OPTION_LABELS[d.shippingOption]}`,qty:1,price:order.shippingCents/100});
 const total=order.totalCents/100;
 let charge;
 try{charge=await createCharge(d.provider,{code,email:d.email,total,items})}
 catch{await cancelPendingOrder(order.id).catch(()=>{});
  throw new CheckoutError(PAYMENT_FAILED_MESSAGE,503)}
 await prisma.payment.create({data:{orderId:order.id,
  provider:charge.provider==='mercado_pago'?'MERCADO_PAGO':charge.provider==='inter'?'INTER':'DEMO',
  method:paymentMethod,
  status:charge.provider==='demo'?'DEMO_PENDING':'PENDING',amountCents:order.totalCents,
  externalId:charge.externalId||charge.txid,preferenceId:charge.preferenceId,
  checkoutUrl:charge.checkoutUrl,pixCopyPaste:charge.pixCopyPaste,rawPayload:safePaymentPayload({provider:charge.provider,status:charge.status,externalId:charge.externalId||charge.txid,preferenceId:charge.preferenceId})}});
 if(user){const cart=await prisma.cart.findUnique({where:{customerId:user.id}});
  if(cart)await prisma.cartItem.deleteMany({where:{cartId:cart.id}})}
 return checkoutResponse(charge,code,total);
}
