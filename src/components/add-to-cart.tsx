'use client';
import {useCartStore} from '@/lib/store';
import type {Product} from '@/lib/product-types';
export function AddToCart({p,label='Adicionar'}:{p:Product;label?:string}){
 const add=useCartStore(s=>s.add);
 return <button className="btn" onClick={()=>add(p)}>{label}</button>;
}
