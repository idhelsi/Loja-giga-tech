'use client';
import {useCartStore} from '@/lib/store';
import type {Product} from '@/lib/product-types';
export function AddToCart({p,label='Adicionar',className='btn'}:{p:Product;label?:string;className?:string}){
 const add=useCartStore(s=>s.add);
 const out=p.stock<=0;
 return <button className={className} disabled={out} onClick={()=>add(p)}>{out&&className==='add-to-cart'?'Indisponível':label}</button>;
}
