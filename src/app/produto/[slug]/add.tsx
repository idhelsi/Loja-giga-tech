'use client';
import type {Product} from '@/lib/product-types';
import {AddToCart} from '@/components/add-to-cart';
export default function AddButton({product}:{product:Product}){
 return <AddToCart p={product} label="Adicionar ao carrinho"/>;
}
