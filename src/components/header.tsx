'use client';
import Link from 'next/link';
import {useState} from 'react';
import {useCartStore} from '@/lib/store';
import {AuthDialog} from './auth-dialog';
export function Header(){
 const count=useCartStore(s=>s.lines.reduce((n,l)=>n+l.qty,0));
 const [open,setOpen]=useState(false);
 const links=<><Link href="/#catalogo" onClick={()=>setOpen(false)}>Catálogo</Link><Link href="/pedidos" onClick={()=>setOpen(false)}>Pedidos</Link></>;
 return <header className="header">
  <button className="menu-btn" aria-label="Abrir menu" aria-expanded={open} onClick={()=>setOpen(true)}>☰</button>
  <Link className="logo" href="/"><img className="logo-img" src="https://raw.githubusercontent.com/idhelsi/Loja-giga-tech/main/assets/image/logo.png" alt="Giga Tech"/></Link>
  <nav className="nav-desktop">{links}<Link className="cart-icon" href="/carrinho" aria-label={`Carrinho com ${count} itens`} title="Carrinho"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>{count>0&&<span className="cart-badge">{count}</span>}</Link><AuthDialog/></nav>
  <div className="nav-mobile-auth"><Link className="cart-icon" href="/carrinho" aria-label={`Carrinho com ${count} itens`} title="Carrinho"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>{count>0&&<span className="cart-badge">{count}</span>}</Link><AuthDialog/></div>
  {open&&<div className="drawer-backdrop" onClick={()=>setOpen(false)}>
   <aside className="drawer" onClick={e=>e.stopPropagation()}>
    <button className="chip drawer-close" aria-label="Fechar menu" onClick={()=>setOpen(false)}>✕ Fechar</button>
    <nav className="drawer-nav">{links}</nav>
   </aside></div>}
 </header>;
}
