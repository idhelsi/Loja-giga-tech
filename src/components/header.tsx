'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {useStore} from '@/lib/store';
import {AuthDialog} from './auth-dialog';
import {categoryLabels,money} from '@/lib/product-types';

const CATEGORY_ICONS:Record<string,string>={relogios:'⌚',smartwatches:'◷',audio:'🎧',beleza:'✦',automotivo:'🚗'};

// Header adaptado da referência aprovada por Douglas (busca central,
// hambúrguer/drawer e balão do carrinho), com identidade própria da loja.
export function Header(){
 const s=useStore();
 const [menuOpen,setMenuOpen]=useState(false);
 const [cartOpen,setCartOpen]=useState(false);
 const [scrolled,setScrolled]=useState(false);
 const [catOpen,setCatOpen]=useState(false);
 const [cat,setCat]=useState('todos');
 const catRef=useRef<HTMLSpanElement>(null);
 const cartRef=useRef<HTMLDivElement>(null);
 const closeAll=()=>{setMenuOpen(false);setCartOpen(false);setCatOpen(false)};

 useEffect(()=>{
  const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')closeAll()};
  document.addEventListener('keydown',onKey);
  return()=>document.removeEventListener('keydown',onKey);
 },[]);
 useEffect(()=>{
  const onScroll=()=>setScrolled(window.scrollY>8);
  onScroll();window.addEventListener('scroll',onScroll,{passive:true});
  return()=>window.removeEventListener('scroll',onScroll);
 },[]);
 useEffect(()=>{
  document.body.classList.toggle('shop-menu-open',menuOpen);
  return()=>document.body.classList.remove('shop-menu-open');
 },[menuOpen]);
 useEffect(()=>{
  if(!catOpen)return;
  const onClick=(e:MouseEvent)=>{if(catRef.current&&!catRef.current.contains(e.target as Node))setCatOpen(false)};
  document.addEventListener('mousedown',onClick);
  return()=>document.removeEventListener('mousedown',onClick);
 },[catOpen]);
 useEffect(()=>{
  if(!menuOpen)return;
  const old=document.body.style.overflow;
  document.body.style.overflow='hidden';
  return()=>{document.body.style.overflow=old};
 },[menuOpen]);
 useEffect(()=>{
  if(!cartOpen)return;
  const onClick=(e:MouseEvent)=>{
   if(cartRef.current&&!cartRef.current.contains(e.target as Node))setCartOpen(false);
  };
  document.addEventListener('mousedown',onClick);
  return()=>document.removeEventListener('mousedown',onClick);
 },[cartOpen]);

 return <header className={`header shop-header${scrolled?' is-scrolled':''}${menuOpen?' sidebar-open':''}`}>
  <button type="button" className="menu-btn shop-menu-btn" aria-label="Abrir menu"
   aria-expanded={menuOpen} aria-haspopup="dialog" onClick={()=>{setCartOpen(false);setMenuOpen(true)}}>☰</button>
  <Link className="logo shop-logo" href="/" aria-label="Giga Tech — início"><img className="logo-img" src="https://raw.githubusercontent.com/idhelsi/Loja-giga-tech/main/assets/image/logo.png" alt="Giga Tech"/></Link>
  <form className="shop-search" method="get" action="/" role="search">
   <input type="hidden" name="cat" value={cat}/>
   <span className="shop-search-select-wrap" ref={catRef}>
    <button type="button" className="shop-search-cat-btn" aria-haspopup="listbox"
     aria-expanded={catOpen} aria-label="Categoria da busca"
     onClick={()=>setCatOpen(v=>!v)}>
     <span>{cat==='todos'?'Tudo':(categoryLabels as Record<string,string>)[cat]}</span>
     <svg className={`shop-search-chevron${catOpen?' open':''}`} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg>
    </button>
    {catOpen&&<span className="shop-search-cat-list" role="listbox" aria-label="Categorias">
     {[['todos','Tudo'],...Object.entries(categoryLabels)].map(([k,v])=>
      <button type="button" key={k} role="option" aria-selected={cat===k}
       className={cat===k?'selected':''}
       onClick={()=>{setCat(k);setCatOpen(false)}}>{v}</button>)}
    </span>}
   </span>
   <span className="shop-search-divider" aria-hidden="true"/>
   <button type="submit" className="shop-search-icon" aria-label="Buscar"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg></button>
   <label className="sr-only" htmlFor="shop-search-input">Buscar produto ou palavra-chave</label>
   <input id="shop-search-input" name="q" type="search" placeholder="Buscar"/>
  </form>
  <div className="shop-actions">
   <div className="shop-cart-wrap" ref={cartRef}>
    <button type="button" className="shop-cart-btn" aria-label={`Abrir carrinho com ${s.count} itens`}
     aria-expanded={cartOpen} aria-haspopup="dialog"
     onClick={()=>{setMenuOpen(false);setCartOpen(v=>!v)}}>
     <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
     <span className="shop-cart-count" aria-hidden="true">{s.count}</span>
    </button>
    {cartOpen&&<section className="cart-popover" role="dialog" aria-label="Resumo do carrinho">
     <div className="cart-popover-head"><h2>Carrinho</h2>
      <button type="button" className="icon-close" aria-label="Fechar carrinho" onClick={()=>setCartOpen(false)}>✕</button></div>
     {!s.items.length?<div className="cart-popover-empty">
       <p>Seu carrinho está vazio.</p>
       <Link className="btn" href="/#catalogo" onClick={closeAll}>Ver catálogo</Link>
      </div>:<>
      <div className="cart-popover-items">
       {s.items.map(i=><article className="cart-popover-item" key={i.product.id}>
        <Link className="cart-popover-thumb" href={`/produto/${i.product.slug}`} onClick={closeAll} aria-label={`Ver ${i.product.name}`}>
         {i.product.imageUrl?<img src={i.product.imageUrl} alt=""/>:<span aria-hidden="true">{i.product.icon||'◆'}</span>}
        </Link>
        <div className="cart-popover-info">
         <Link href={`/produto/${i.product.slug}`} onClick={closeAll}>{i.product.name}</Link>
         <span className="cart-popover-meta">{i.product.categoryName||categoryLabels[i.product.category]}</span>
         <span className="cart-popover-qty">
          <button type="button" aria-label={`Diminuir quantidade de ${i.product.name}`} onClick={()=>s.setQty(i.product.id,i.qty-1)}>−</button>
          <span aria-label={`Quantidade: ${i.qty}`}>{i.qty}</span>
          <button type="button" aria-label={`Aumentar quantidade de ${i.product.name}`} onClick={()=>s.setQty(i.product.id,Math.min(i.product.stock||99,i.qty+1))}>+</button>
          <button type="button" className="cart-popover-remove" onClick={()=>s.remove(i.product.id)}>Remover</button>
         </span>
        </div>
        <div className="cart-popover-price">
         {i.product.oldPrice&&i.product.oldPrice>i.product.price&&<s>{money(i.product.oldPrice*i.qty)}</s>}
         <strong>{money(i.product.price*i.qty)}</strong>
        </div>
       </article>)}
      </div>
      <div className="cart-popover-foot">
       <div className="cart-popover-subtotal"><span>Subtotal:</span><strong>{money(s.total)}</strong></div>
       <Link className="btn cart-popover-finalize" href="/checkout" onClick={closeAll}>Finalizar</Link>
       <Link className="cart-popover-view" href="/carrinho" onClick={closeAll}>Ver carrinho</Link>
      </div>
     </>}
    </section>}
   </div>
   <AuthDialog/>
  </div>

  {menuOpen&&<div className="drawer-backdrop shop-drawer-backdrop" onClick={()=>setMenuOpen(false)}>
   <aside className="drawer shop-drawer" role="dialog" aria-modal="true" aria-label="Menu da loja"
    onClick={e=>e.stopPropagation()}>
    <div className="shop-drawer-head"><span className="shop-drawer-head-spacer" aria-hidden="true"/><span className="logo shop-logo"><img className="logo-img" src="https://raw.githubusercontent.com/idhelsi/Loja-giga-tech/main/assets/image/logo.png" alt="Giga Tech"/></span>
     <button type="button" className="icon-close" aria-label="Fechar menu" autoFocus onClick={()=>setMenuOpen(false)}>✕</button>
    </div>
    <nav className="drawer-nav shop-drawer-nav" aria-label="Navegação principal">
     <Link href="/" onClick={closeAll}><span aria-hidden="true">⌂</span> Início</Link>
     <Link href="/#catalogo" onClick={closeAll}><span aria-hidden="true">▦</span> Catálogo</Link>
     <h2>Categorias</h2>
     {Object.entries(categoryLabels).map(([k,v])=>
      <Link key={k} href={`/?cat=${k}#catalogo`} onClick={closeAll}>
       <span aria-hidden="true">{CATEGORY_ICONS[k]||'◆'}</span> {v}<span className="drawer-chevron" aria-hidden="true">›</span>
      </Link>)}
     <h2>Minha conta</h2>
     <Link href="/pedidos" onClick={closeAll}><span aria-hidden="true">▤</span> Meus pedidos</Link>
     <Link href="/perfil" onClick={closeAll}><span aria-hidden="true">◉</span> Perfil / Entrar</Link>
     <Link href="/carrinho" onClick={closeAll}><span aria-hidden="true">🛒</span> Meu carrinho</Link>
     <Link href="/duvidas" onClick={closeAll}><span aria-hidden="true">? </span> Perguntas frequentes</Link>
     <a href="https://wa.me/5595981076408" target="_blank" rel="noreferrer" onClick={closeAll}><span aria-hidden="true">💬</span> WhatsApp da loja</a>
    </nav>
   </aside>
  </div>}
 </header>;
}
