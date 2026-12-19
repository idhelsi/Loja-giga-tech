import 'server-only';
import {demoPaymentsAllowed,type Charge} from './inter';
export async function createMercadoPagoCheckout(order:{code:string;email:string;items:{name:string;qty:number;price:number}[]}):Promise<Charge>{
 const token=process.env.MERCADO_PAGO_ACCESS_TOKEN;
 if(!token){if(!demoPaymentsAllowed())throw new Error('Pagamento Mercado Pago não configurado');return {provider:'demo',status:'demo_pending',txid:order.code,message:'Demo Mercado Pago: configure MERCADO_PAGO_ACCESS_TOKEN para Pix/cartão reais.'}};
 const base=(process.env.NEXT_PUBLIC_APP_URL||'http://localhost:3000').replace(/\/$/,'');
 const res=await fetch('https://api.mercadopago.com/checkout/preferences',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({items:order.items.map(i=>({title:i.name,quantity:i.qty,unit_price:i.price,currency_id:'BRL'})),payer:{email:order.email},external_reference:order.code,back_urls:{success:`${base}/pedidos?status=success`,pending:`${base}/pedidos?status=pending`,failure:`${base}/pedidos?status=failure`},auto_return:'approved',notification_url:`${base}/api/webhooks/mercadopago`})});
 const data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.message||'Mercado Pago recusou a preferência');
 return {provider:'mercado_pago',status:'pending',txid:order.code,preferenceId:data.id,checkoutUrl:data.init_point||data.sandbox_init_point,message:'Checkout Mercado Pago criado (Pix e cartão).',raw:data};
}
