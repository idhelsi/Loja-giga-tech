'use client';
import Link from 'next/link';
import {useStore} from '@/lib/store';
import {money} from '@/lib/product-types';

export default function Page(){
 const s=useStore();
 return <section className="panel cart-panel">
  <div className="checkout-top"><h1>Meu Carrinho</h1><Link className="checkout-continue" href="/#catalogo">Continuar Comprando</Link></div>
  {!s.items.length&&<p>Seu carrinho está vazio.</p>}
  {s.items.length>0&&<div className="checkout-card-head"><h2>Produto</h2><button type="button" className="checkout-clear" onClick={()=>s.clear()}>Limpar Carrinho</button></div>}
  {s.items.map(i=><div className="cart-line" key={i.product.id}>
   <Link className="cart-thumb" href={`/produto/${i.product.slug}`} aria-label={`Ver ${i.product.name}`}>
    {i.product.imageUrl
     ?<img src={i.product.imageUrl} alt={i.product.name}/>
     :<span className="cart-thumb-fallback" aria-hidden="true">{i.product.icon||'◆'}</span>}
   </Link>
   <div className="cart-item-info">
    <Link className="cart-item-name" href={`/produto/${i.product.slug}`}>{i.product.name}</Link>
    <span className="cart-unit-price">{money(i.product.price)} cada</span>
    <label className="cart-qty">Quantidade
     <input type="number" min="1" max={i.product.stock||99} value={i.qty}
      onChange={e=>s.setQty(i.product.id,Number(e.target.value))}/>
    </label>
   </div>
   <div className="cart-item-side">
    <strong className="cart-subtotal">{money(i.product.price*i.qty)}</strong>
    {i.qty>1&&<span className="cart-subtotal-detail">{i.qty} × {money(i.product.price)}</span>}
    <button type="button" className="cart-remove" onClick={()=>s.remove(i.product.id)}>Remover</button>
   </div>
  </div>)}
  <h2>Total: {money(s.total)}</h2>
  {s.items.length>0&&<Link className="btn" href="/checkout">Ir ao checkout</Link>}
 </section>;
}
