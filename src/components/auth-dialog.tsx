'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {useCartStore} from '@/lib/store';
import {identifySchema,loginSchema,registerSchema} from '@/lib/validation';
import {useLocale} from './locale-provider';
type Step='email'|'login'|'register';
// Dialog em etapas (padrão B7Store): e-mail -> login ou cadastro.
// Montado sempre no header (fechado), abre sem flash de página nova.
export function AuthDialog(){
 const ref=useRef<HTMLDialogElement>(null);
 const [step,setStep]=useState<Step>('email');
 const [email,setEmail]=useState('');const [msg,setMsg]=useState('');const [busy,setBusy]=useState(false);
 const clear=useCartStore(s=>s.clear);
 const {t}=useLocale();
 const [user,setUser]=useState<{name:string;avatarUrl?:string|null}|null>(null);
 const [panelOpen,setPanelOpen]=useState(false);
 const panelRef=useRef<HTMLSpanElement>(null);
 useEffect(()=>{fetch('/api/auth/me').then(r=>r.ok?r.json():null).then(setUser).catch(()=>{})},[]);
 useEffect(()=>{
  const openAuth=()=>{setStep('email');setMsg('');ref.current?.showModal()};
  window.addEventListener('giga-open-auth',openAuth);
  return()=>window.removeEventListener('giga-open-auth',openAuth);
 },[]);
 useEffect(()=>{
  if(!panelOpen)return;
  const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')setPanelOpen(false)};
  const onClick=(e:MouseEvent)=>{
   if(panelRef.current&&!panelRef.current.contains(e.target as Node))setPanelOpen(false);
  };
  document.addEventListener('keydown',onKey);
  document.addEventListener('mousedown',onClick);
  return()=>{document.removeEventListener('keydown',onKey);document.removeEventListener('mousedown',onClick)};
 },[panelOpen]);
 function afterAuth(){
  clear();
  let pending=false;
  try{pending=Boolean(sessionStorage.getItem('giga-support-pending'))}catch{}
  window.location.href=pending?'/duvidas':window.location.pathname+window.location.search;
 }
 async function logout(){await fetch('/api/auth/logout',{method:'POST'});window.location.reload()}
 function open(){setStep('email');setMsg('');ref.current?.showModal()}
 async function post(url:string,body:unknown){
  const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  return {ok:r.ok,data:await r.json().catch(()=>({}))};
 }
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy)return;setBusy(true);setMsg('');
  const f=new FormData(e.currentTarget);
  try{
   if(step==='email'){
    const v=identifySchema.safeParse({email:String(f.get('email')||'')});
    if(!v.success){setMsg('E-mail inválido');return}
    const {ok,data}=await post('/api/auth/identify',v.data);
    if(!ok){setMsg(data.message||'Erro');return}
    setEmail(v.data.email);
    if(data.guest){setMsg('Este e-mail foi usado como visitante. Fale com a loja para ativar a conta.');return}
    setStep(data.exists?'login':'register');return;
   }
   if(step==='login'){
    const v=loginSchema.safeParse({email,password:String(f.get('password')||'')});
    if(!v.success){setMsg('Senha mínima de 10 caracteres');return}
    const {ok,data}=await post('/api/auth/login',v.data);
    if(!ok){setMsg(data.message||'Erro');return}
    afterAuth();return;
   }
   const v=registerSchema.safeParse({name:String(f.get('name')||''),email,password:String(f.get('password')||'')});
   if(!v.success){setMsg('Confira nome, e-mail e senha (mín. 10)');return}
   const {ok,data}=await post('/api/auth/register',v.data);
   if(!ok){setMsg(data.message||'Erro');return}
   afterAuth();
  }finally{setBusy(false)}
 }
 return <>
  {user?<span className="user-menu-wrap" ref={panelRef}>
   <button type="button" className="user-avatar-btn" aria-label={`Abrir menu da conta de ${user.name}`}
    aria-expanded={panelOpen} aria-haspopup="dialog" onClick={()=>setPanelOpen(v=>!v)}>
    {user.avatarUrl?<img src={user.avatarUrl} alt="" className="avatar"/>:<span className="avatar avatar-initial">{user.name.charAt(0).toUpperCase()}</span>}
   </button>
   {panelOpen&&<section className="user-panel" role="dialog" aria-label={t.accountMenu}>
    <div className="user-panel-head">
     {user.avatarUrl?<img src={user.avatarUrl} alt="" className="avatar avatar-large"/>:<span className="avatar avatar-large avatar-initial">{user.name.charAt(0).toUpperCase()}</span>}
     <div><strong>{t.hello}, {user.name.split(' ')[0]}!</strong><span>{t.myAccount}</span></div>
     <button type="button" className="icon-close" aria-label="Fechar menu da conta" onClick={()=>setPanelOpen(false)}>✕</button>
    </div>
    <nav className="user-panel-nav" aria-label={t.myAccount}>
     <Link href="/pedidos" onClick={()=>setPanelOpen(false)}><span aria-hidden="true">▤</span> {t.myOrders}</Link>
     <Link href="/perfil" onClick={()=>setPanelOpen(false)}><span aria-hidden="true">◉</span> {t.myProfile}</Link>
     <Link href="/carrinho" onClick={()=>setPanelOpen(false)}><span aria-hidden="true">🛒</span> {t.myCart}</Link>
     <Link href="/duvidas" onClick={()=>setPanelOpen(false)}><span aria-hidden="true">? </span> {t.faq}</Link>
     <a href="https://wa.me/5595981076408" target="_blank" rel="noreferrer" onClick={()=>setPanelOpen(false)}><span aria-hidden="true">💬</span> {t.whatsappStore}</a>
    </nav>
    <button type="button" className="user-panel-logout" onClick={logout}>{t.logout}</button>
   </section>}
  </span>:<button className="chip" onClick={open}>{t.login}</button>}
  <dialog ref={ref} className="auth-dialog">
   <form onSubmit={submit}>
    <h2>{step==='email'?'Entrar ou criar conta':step==='login'?'Bem-vindo de volta':'Criar conta'}</h2>
    {step==='email'&&<label>E-mail<input name="email" type="email" required autoFocus/></label>}
    {step!=='email'&&<p className="notice">{email}</p>}
    {step==='register'&&<label>Nome<input name="name" required autoFocus/></label>}
    {step!=='email'&&<label>Senha<input name="password" type="password" required minLength={10} autoFocus={step==='login'}/></label>}
    {msg&&<p className="notice">{msg}</p>}
    <div className="row">
     <button className="btn" disabled={busy}>{busy?'Aguarde...':step==='email'?'Continuar':step==='login'?'Entrar':'Cadastrar'}</button>
     {step!=='email'&&<button type="button" className="chip" onClick={()=>setStep('email')}>Trocar e-mail</button>}
     <button type="button" className="chip" onClick={()=>ref.current?.close()}>Fechar</button>
    </div>
   </form>
  </dialog>
 </>;
}
