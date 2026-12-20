import 'server-only';
// Camada própria de pagamento: checkout/webhook falam só com esta fachada;
// trocar provedor (MP/Inter) não vaza para rota nem para o front.
export {createInterPix,createPixCharge,type Charge} from './inter';
export {demoPaymentsAllowed,paymentProviderConfigured,publicPaymentAvailability,safePaymentPayload,type PaymentProvider} from './config';
export {createMercadoPagoCheckout} from './mercadopago';
import {createInterPix,type Charge} from './inter';
import {createMercadoPagoCheckout} from './mercadopago';
export async function createCharge(provider:'mercado_pago'|'inter',order:{code:string;email:string;total:number;items:{name:string;qty:number;price:number}[]}):Promise<Charge>{
 return provider==='mercado_pago'?createMercadoPagoCheckout(order):createInterPix(order.total,order.code);
}
