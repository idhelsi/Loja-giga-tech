'use client';
import Link from 'next/link';
import {useState} from 'react';
import {useCartStore} from '@/lib/store';
import {AuthDialog} from './auth-dialog';
export function Header(){
 const count=useCartStore(s=>s.lines.reduce((n,l)=>n+l.qty,0));
 const [open,setOpen]=useState(false);
 const links=<><Link href="/#catalogo" onClick={()=>setOpen(false)}>Catálogo</Link><Link href="/pedidos" onClick={()=>setOpen(false)}>Pedidos</Link><Link href="/carrinho" onClick={()=>setOpen(false)}>Carrinho ({count})</Link></>;
 return <header className="header">
  <button className="menu-btn" aria-label="Abrir menu" aria-expanded={open} onClick={()=>setOpen(true)}>☰</button>
  <Link className="logo" href="/">GIGA<span> TECH</span></Link>
  <nav className="nav-desktop">{links}<AuthDialog/></nav>
  <div className="nav-mobile-auth"><AuthDialog/></div>
  {open&&<div className="drawer-backdrop" onClick={()=>setOpen(false)}>
   <aside className="drawer" onClick={e=>e.stopPropagation()}>
    <button className="chip drawer-close" aria-label="Fechar menu" onClick={()=>setOpen(false)}>✕ Fechar</button>
    <nav className="drawer-nav">{links}</nav>
   </aside></div>}
 </header>;
}
