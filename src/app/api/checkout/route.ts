import {NextResponse} from 'next/server';
import {checkoutSchema} from '@/lib/validation';
import {currentUser,rateLimit,clientKey} from '@/lib/security';
import {checkout,CheckoutError} from '@/lib/services/checkout';
import {fail,invalid,checkOrigin} from '@/lib/api';
export async function POST(req:Request){const o=checkOrigin(req);if(o)return o;
 if(!rateLimit(clientKey(req,'checkout'),10))return fail('RATE_LIMITED','Muitas tentativas',429);
 const parsed=checkoutSchema.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return invalid('Confira os dados do checkout e tente novamente.');
 try{return NextResponse.json(await checkout(parsed.data,await currentUser()))}
 catch(e){if(e instanceof CheckoutError)return fail('CHECKOUT_ERROR',e.message,e.status);
  return fail('CHECKOUT_UNAVAILABLE','Não foi possível iniciar o pagamento agora. Tente de novo em instantes.',503)}
}
