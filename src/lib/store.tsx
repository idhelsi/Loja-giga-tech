'use client';
import {create} from 'zustand';
import {persist,createJSONStorage} from 'zustand/middleware';
import {useEffect,useMemo,type ReactNode} from 'react';
import type {Product} from '@/lib/product-types';
export type CartLine={productId:string;slug:string;qty:number};
export type CartItem={product:Product;qty:number};
export type Order={id:string;createdAt:string;total:number;status:string;phone?:string;deliveryMethod?:string;shippingCents?:number;shippingEta?:string;shipZip?:string;shipCity?:string;shipState?:string;character?:string;server?:string;faction?:string;items:{name:string;qty:number;price:number}[];payment:string};
type State={
 lines:CartLine[];products:Record<string,Product>;orders:Order[];hydrated:boolean;
 add:(p:Product)=>void;remove:(id:string)=>void;setQty:(id:string,q:number)=>void;clear:()=>void;
 saveOrder:(o:Order)=>void;registerProducts:(ps:Product[])=>void;setHydrated:()=>void;
};
// Carrinho mínimo (padrão B7Store): persiste só id/slug/qtd; preço/nome vêm
// sempre do catálogo atual, nunca de snapshot velho no navegador.
function syncGuestCookie(lines:CartLine[]){
 fetch('/api/cart/guest',{method:'PUT',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({items:lines})}).catch(()=>{});
}
export const useCartStore=create<State>()(persist((set,get)=>({
 lines:[],products:{},orders:[],hydrated:false,
 add:p=>{set(s=>({products:{...s.products,[p.id]:p},
   lines:s.lines.some(l=>l.productId===p.id)
    ?s.lines.map(l=>l.productId===p.id?{...l,qty:Math.min(99,l.qty+1)}:l)
    :[...s.lines,{productId:p.id,slug:p.slug,qty:1}]}));syncGuestCookie(get().lines)},
 remove:id=>{set(s=>({lines:s.lines.filter(l=>l.productId!==id)}));syncGuestCookie(get().lines)},
 setQty:(id,q)=>{set(s=>({lines:s.lines.map(l=>l.productId===id?{...l,qty:Math.max(1,Math.min(99,q))}:l)}));syncGuestCookie(get().lines)},
 clear:()=>{set({lines:[]});fetch('/api/cart/guest',{method:'DELETE'}).catch(()=>{})},
 saveOrder:o=>set(s=>({orders:[o,...s.orders]})),
 registerProducts:ps=>set(s=>({products:{...s.products,...Object.fromEntries(ps.map(p=>[p.id,p]))}})),
 setHydrated:()=>set({hydrated:true}),
}),{name:'gigatech-cart-v2',storage:createJSONStorage(()=>localStorage),skipHydration:true,
 partialize:s=>({lines:s.lines,orders:s.orders}) as State,
 onRehydrateStorage:()=>state=>{state?.setHydrated()}}));
export function StoreProvider({children}:{children:ReactNode}){
 useEffect(()=>{useCartStore.persist.rehydrate();
  // Resolve produtos das linhas persistidas + migra carrinho antigo se houver.
  fetch('/api/products').then(r=>r.ok?r.json():[]).then((ps:Product[])=>{
   if(Array.isArray(ps))useCartStore.getState().registerProducts(ps)}).catch(()=>{});
 },[]);
 return <>{children}</>;
}
export function useStore(){
 const lines=useCartStore(s=>s.lines),products=useCartStore(s=>s.products),
  orders=useCartStore(s=>s.orders),add=useCartStore(s=>s.add),remove=useCartStore(s=>s.remove),
  setQty=useCartStore(s=>s.setQty),clear=useCartStore(s=>s.clear),saveOrder=useCartStore(s=>s.saveOrder);
 return useMemo(()=>{
  const items:CartItem[]=lines.flatMap(l=>{const p=products[l.productId]||Object.values(products).find(x=>x.slug===l.slug);
   return p?[{product:p,qty:l.qty}]:[]});
  return {items,orders,add,remove,setQty,clear,saveOrder,
   total:items.reduce((s,i)=>s+i.product.price*i.qty,0),
   count:lines.reduce((s,l)=>s+l.qty,0)};
 },[lines,products,orders,add,remove,setQty,clear,saveOrder]);
}
