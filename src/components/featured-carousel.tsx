'use client';
import Link from 'next/link';import {useEffect,useState} from 'react';import {money,type Product} from '@/lib/product-types';import {normalizePixDiscountPercent,pixPriceCents} from '@/lib/pix-discount';
export function FeaturedCarousel({products,pixDiscountPercent=0}:{products:Product[];pixDiscountPercent?:number}){
 const pixPercent=normalizePixDiscountPercent(pixDiscountPercent);
 const [i,setI]=useState(0);const n=products.length;
 useEffect(()=>{if(n<2)return;const t=setInterval(()=>setI(v=>(v+1)%n),4000);return()=>clearInterval(t)},[n]);
 if(!n)return null;const p=products[i%n];
 return <section className="carousel" aria-label="Produtos em destaque">
  <button className="carousel-btn" aria-label="Anterior" onClick={()=>setI((i-1+n)%n)}>‹</button>
  <Link className="carousel-slide" href={`/produto/${p.slug}`}>
   {p.imageUrl?<img src={p.imageUrl} alt={p.name}/>:<div className="carousel-icon">{p.icon}</div>}
   <div><small>Destaque</small><h2>{p.name}</h2><strong>{money(pixPercent>0?pixPriceCents(Math.round(p.price*100),pixPercent)/100:p.price)}</strong>{pixPercent>0&&<span className="carousel-pix-line">À vista no PIX (-{pixPercent}%)</span>}</div>
  </Link>
  <button className="carousel-btn" aria-label="Próximo" onClick={()=>setI((i+1)%n)}>›</button>
  <div className="carousel-dots">{products.map((x,j)=><button key={x.id} aria-label={`Destaque ${j+1}`} className={j===i?'active':''} onClick={()=>setI(j)}/>)}</div>
 </section>}
