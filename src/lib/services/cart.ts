import 'server-only';
import {cookies} from 'next/headers';
import {prisma,hasDatabase} from '../db';
import {mapProduct} from '../catalog';
export type CartLine={productId:string;slug?:string;qty:number};
const GUEST_COOKIE='giga_guest_cart';
// Carrinho guest mínimo (só id/slug/qtd) em cookie httpOnly: o servidor lê no
// login/cadastro e faz merge para o Cart do banco, sem depender do client.
export async function setGuestCart(items:CartLine[]){
 (await cookies()).set(GUEST_COOKIE,JSON.stringify(items.slice(0,50)),{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:30*86400});
}
export async function readGuestCart():Promise<CartLine[]>{
 try{const raw=(await cookies()).get(GUEST_COOKIE)?.value;const arr=raw?JSON.parse(raw):[];
  return Array.isArray(arr)?arr.filter(i=>i&&typeof i.productId==='string'&&Number.isInteger(i.qty)&&i.qty>0).slice(0,50):[]}catch{return[]}
}
export async function clearGuestCart(){
 (await cookies()).set(GUEST_COOKIE,'',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:0});
}
export async function cartPayload(customerId:string){
 const cart=await prisma.cart.findUnique({where:{customerId},include:{items:{include:{product:{include:{category:true}}}}}});
 return {items:(cart?.items||[]).map((i:{product:Parameters<typeof mapProduct>[0];quantity:number;unitPriceCentsSnapshot:number})=>({product:mapProduct(i.product),qty:i.quantity,unitPriceSnapshot:i.unitPriceCentsSnapshot/100}))};
}
// Merge guest -> conta: soma quantidades respeitando estoque, snapshot = preço atual.
export async function mergeCartItems(customerId:string,items:CartLine[]){
 if(!hasDatabase()||!items.length)return;
 const cart=await prisma.cart.upsert({where:{customerId},update:{},create:{customerId}});
 for(const item of items){
  const product=await prisma.product.findFirst({where:{OR:[{id:item.productId},...(item.slug?[{slug:item.slug}]:[])],status:'ACTIVE'}});
  if(!product)continue;
  if(item.qty===0){await prisma.cartItem.deleteMany({where:{cartId:cart.id,productId:product.id}});continue}
  const existing=await prisma.cartItem.findUnique({where:{cartId_productId:{cartId:cart.id,productId:product.id}}});
  const qty=Math.min(product.stock,(existing?.quantity||0)+item.qty);
  if(qty<=0)continue;
  await prisma.cartItem.upsert({where:{cartId_productId:{cartId:cart.id,productId:product.id}},
   update:{quantity:qty,unitPriceCentsSnapshot:product.priceCents},
   create:{cartId:cart.id,productId:product.id,quantity:qty,unitPriceCentsSnapshot:product.priceCents}});
 }
}
export async function mergeGuestCartOnLogin(customerId:string){
 const items=await readGuestCart();
 if(items.length){await mergeCartItems(customerId,items);await clearGuestCart();}
}
