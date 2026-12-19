'use client';
import type {Product} from '@/data/products';
import {AddToCart} from '@/components/add-to-cart';
export default function AddButton({product}:{product:Product}){
 return <AddToCart p={product} label="Adicionar ao carrinho"/>;
}
