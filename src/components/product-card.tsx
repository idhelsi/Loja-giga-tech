import Link from 'next/link';
import type {Product} from '@/lib/product-types';
import {AddToCart} from './add-to-cart';
import {RatingStars} from './rating-stars';
import {normalizePixDiscountPercent,pixPriceCents} from '@/lib/pix-discount';
// Card no modelo antigo da Giga Tech (print de Douglas, 2026-12-19):
// imagem 240px, nome cinza, preço verde "250,00 R$", Pix + 12x e
// botão verde de largura total. Estrelas compactas entre nome e preço.
const fmt=(v:number)=>v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
export function ProductCard({p,pixDiscountPercent=0}:{p:Product;pixDiscountPercent?:number}){
 const out=p.stock<=0;
 // Desconto Pix ligado: preço principal é o do Pix; o 12x continua sobre
 // o preço cheio (cartão). Desligado (0): visual antigo intacto.
 const pixPercent=normalizePixDiscountPercent(pixDiscountPercent);
 const pixPrice=pixPriceCents(Math.round(p.price*100),pixPercent)/100;
 return <article className="card">
  <Link href={`/produto/${p.slug}`} aria-label={p.name}>
   {p.imageUrl?<img className="product-img" src={p.imageUrl} alt={p.name}/>:<div className="icon">{p.icon}</div>}
  </Link>
  {p.badge&&<span className="badge">{p.badge}</span>}
  <div className="card-body">
   <h3><Link href={`/produto/${p.slug}`}>{p.name}</Link></h3>
   <RatingStars average={p.ratingAverage} count={p.ratingCount}/>
   <div className="old-price">{p.oldPrice?`${fmt(p.oldPrice)} R$`:''}</div>
   <div className="price">{fmt(pixPercent>0?pixPrice:p.price)} R$</div>
   <div className="pix-line">{pixPercent>0?`À vista no PIX (-${pixPercent}%)`:'À vista no PIX'}</div>
   <div className="installment-line">ou até <strong>12x</strong> de R$ {fmt(p.price/12)}</div>
  </div>
  <AddToCart p={p} className="add-to-cart" label={out?'Indisponível':'Adicionar ao Carrinho'}/>
 </article>;
}
export function CatalogSkeleton(){
 return <div className="grid" aria-busy="true">{Array.from({length:6}).map((_,i)=>
  <div className="card skeleton" key={i}><div className="sk-line"/><div className="sk-line short"/><div className="sk-line"/></div>)}</div>;
}
