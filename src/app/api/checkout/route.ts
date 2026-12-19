import {NextResponse} from 'next/server';
import {checkoutSchema} from '@/lib/validation';
import {currentUser,rateLimit,clientKey} from '@/lib/security';
import {checkout,CheckoutError} from '@/lib/services/checkout';
import {fail,invalid,checkOrigin} from '@/lib/api';
export async function POST(req:Request){const o=checkOrigin(req);if(o)return o;
 if(!rateLimit(clientKey(req,'checkout'),10))return fail('RATE_LIMITED','Muitas tentativas',429);
 const parsed=checkoutSchema.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return invalid('Checkout inválido',parsed.error.issues);
 try{return NextResponse.json(await checkout(parsed.data,await currentUser()))}
 catch(e){if(e instanceof CheckoutError)return fail('CHECKOUT_ERROR',e.message,e.status);
  return fail('CHECKOUT_ERROR','Erro no checkout',400)}
}
