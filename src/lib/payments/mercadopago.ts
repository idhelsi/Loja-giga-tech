import 'server-only';
import type {Charge} from './inter';
import {demoPaymentsAllowed,paymentProviderConfigured} from './config';
export async function createMercadoPagoCheckout(order:{code:string;email:string;items:{name:string;qty:number;price:number}[]}):Promise<Charge>{
 const token=process.env.MERCADO_PAGO_ACCESS_TOKEN;
 if(!paymentProviderConfigured('mercado_pago')||!token){if(!demoPaymentsAllowed())throw new Error('payment_provider_unavailable');return {provider:'demo',status:'demo_pending',txid:order.code,message:'Pagamento de demonstração: nenhuma cobrança real foi criada.'}};
 const base=(process.env.NEXT_PUBLIC_APP_URL||'http://localhost:3000').replace(/\/$/,'');
 const res=await fetch('https://api.mercadopago.com/checkout/preferences',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({items:order.items.map(i=>({title:i.name,quantity:i.qty,unit_price:i.price,currency_id:'BRL'})),payer:{email:order.email},external_reference:order.code,back_urls:{success:`${base}/pedidos?status=success`,pending:`${base}/pedidos?status=pending`,failure:`${base}/pedidos?status=failure`},auto_return:'approved',notification_url:`${base}/api/webhooks/mercadopago`})});
 const data=await res.json().catch(()=>({}));if(!res.ok)throw new Error('payment_provider_failed');
 return {provider:'mercado_pago',status:'pending',txid:order.code,preferenceId:data.id,checkoutUrl:data.init_point||data.sandbox_init_point,message:'Checkout Mercado Pago criado (Pix e cartão).'};
}
