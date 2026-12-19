import {NextResponse} from 'next/server';
import {cartSchema} from '@/lib/validation';
import {setGuestCart,readGuestCart,clearGuestCart} from '@/lib/services/cart';
import {invalid,checkOrigin} from '@/lib/api';
// Espelha o carrinho guest mínimo em cookie httpOnly p/ merge no login.
export async function GET(){return NextResponse.json({items:await readGuestCart()})}
export async function PUT(req:Request){const o=checkOrigin(req);if(o)return o;
 const p=cartSchema.safeParse(await req.json().catch(()=>null));
 if(!p.success)return invalid('Carrinho inválido');
 await setGuestCart(p.data.items.filter(i=>i.qty>0));
 return NextResponse.json({ok:true});
}
export async function DELETE(req:Request){const o=checkOrigin(req);if(o)return o;await clearGuestCart();return NextResponse.json({ok:true})}
