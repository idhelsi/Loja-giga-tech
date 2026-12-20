'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {supportReplySchema,supportSchema} from '@/lib/validation';

// Chat discreto de suporte: só abre a partir das perguntas frequentes,
// exige login e salva a conversa na conta do cliente e no admin.
// Não pede nome nem método de contato.
export type SupportOrigin={id:string;question:string}|null;
type Reply={id:string;author:string;body:string;createdAt:string};
type Thread={
 id:string;message:string;status:string;faqId:string|null;
 faqQuestion:string|null;createdAt:string;updatedAt:string;replies:Reply[];
};
const PENDING_KEY='giga-support-pending';

export function rememberSupportIntent(origin:SupportOrigin,threadId?:string){
 try{sessionStorage.setItem(PENDING_KEY,JSON.stringify({origin,threadId:threadId||null}))}catch{}
}
export function takeSupportIntent():{origin:SupportOrigin;threadId:string|null}|null{
 try{
  const raw=sessionStorage.getItem(PENDING_KEY);
  if(!raw)return null;
  sessionStorage.removeItem(PENDING_KEY);
  const parsed=JSON.parse(raw);
  return {origin:parsed.origin||null,threadId:parsed.threadId||null};
 }catch{return null}
}

export function SupportChatDrawer({open,origin,initialThreadId,onClose}:{
 open:boolean;origin:SupportOrigin;initialThreadId?:string|null;onClose:()=>void;
}){
 const [auth,setAuth]=useState<'loading'|'in'|'out'>('loading');
 const [userName,setUserName]=useState('');
 const [threads,setThreads]=useState<Thread[]>([]);
 const [selectedId,setSelectedId]=useState<string|null>(null);
 const [composing,setComposing]=useState(false);
 const [draft,setDraft]=useState('');
 const [msg,setMsg]=useState('');
 const [sending,setSending]=useState(false);
 const listRef=useRef<HTMLDivElement>(null);
 const closeRef=useRef<HTMLButtonElement>(null);
 const initialAppliedRef=useRef(false);
 const selected=threads.find(t=>t.id===selectedId)||null;

 const load=useCallback(async()=>{
  try{
   const me=await fetch('/api/auth/me',{cache:'no-store'});
   if(!me.ok){setAuth('out');return}
   const user=await me.json();
   setUserName(user.name||'');
   const r=await fetch('/api/support',{cache:'no-store'});
   if(r.status===401){setAuth('out');return}
   if(!r.ok)throw new Error('support');
   const rows=await r.json();
   setAuth('in');
   setThreads(Array.isArray(rows)?rows:[]);
   setSelectedId(current=>{
    if(initialThreadId&&!initialAppliedRef.current&&rows.some((t:Thread)=>t.id===initialThreadId)){
     initialAppliedRef.current=true;
     return initialThreadId;
    }
    if(current&&rows.some((t:Thread)=>t.id===current))return current;
    return null;
   });
  }catch{
   setMsg('Não consegui carregar suas conversas agora. Tente de novo em instantes.');
  }
 },[initialThreadId]);

 useEffect(()=>{
  if(!open)return;
  initialAppliedRef.current=false;
  const first=setTimeout(()=>{
   setMsg('');
   setComposing(Boolean(origin)&&!initialThreadId);
   if(initialThreadId)setSelectedId(initialThreadId);
   load();
  },0);
  const timer=setInterval(load,5000);
  return()=>{clearTimeout(first);clearInterval(timer)};
 },[open,origin,initialThreadId,load]);

 useEffect(()=>{
  if(!open)return;
  closeRef.current?.focus();
  const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()};
  document.addEventListener('keydown',onKey);
  const prev=document.body.style.overflow;
  document.body.style.overflow='hidden';
  return()=>{document.removeEventListener('keydown',onKey);document.body.style.overflow=prev};
 },[open,onClose]);

 useEffect(()=>{
  const el=listRef.current;
  if(el)el.scrollTop=el.scrollHeight;
 },[selected?.id,selected?.replies.length]);

 function askLogin(){
  rememberSupportIntent(origin,initialThreadId||undefined);
  window.dispatchEvent(new Event('giga-open-auth'));
 }

 async function start(e:React.FormEvent){
  e.preventDefault();
  const parsed=supportSchema.safeParse({message:draft,faqId:origin?.id});
  if(!parsed.success){setMsg('Escreva sua dúvida para a loja.');return}
  setSending(true);setMsg('');
  try{
   const r=await fetch('/api/support',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(parsed.data),
   });
   const d=await r.json().catch(()=>({}));
   if(r.status===401){setAuth('out');return}
   if(!r.ok||!d.thread)throw new Error(d.message||'Erro ao enviar.');
   setThreads(ts=>[d.thread,...ts.filter(t=>t.id!==d.thread.id)]);
   setSelectedId(d.thread.id);
   setComposing(false);
   setDraft('');
  }catch(err){
   setMsg(err instanceof Error?err.message:'Erro de conexão. Tente de novo.');
  }finally{setSending(false)}
 }

 async function send(e:React.FormEvent){
  e.preventDefault();
  if(!selected)return;
  const parsed=supportReplySchema.safeParse({message:draft});
  if(!parsed.success){setMsg('Escreva uma mensagem.');return}
  setSending(true);setMsg('');
  try{
   const r=await fetch(`/api/support/${selected.id}`,{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(parsed.data),
   });
   const d=await r.json().catch(()=>({}));
   if(r.status===401){setAuth('out');return}
   if(!r.ok)throw new Error(d.message||'Erro ao enviar.');
   setThreads(ts=>ts.map(t=>t.id===selected.id
    ?{...t,status:'OPEN',updatedAt:new Date().toISOString(),replies:[...t.replies,d]}
    :t));
   setDraft('');
  }catch(err){
   setMsg(err instanceof Error?err.message:'Erro de conexão. Tente de novo.');
  }finally{setSending(false)}
 }

 if(!open)return null;
 const bubbles=selected
  ?[{id:'first',author:'CUSTOMER',body:selected.message,createdAt:selected.createdAt},...selected.replies]
  :[];

 return <>
  <div className="support-drawer-backdrop" onClick={onClose}/>
  <aside className="support-drawer" role="dialog" aria-modal="true" aria-label="Conversa com a loja">
   <div className="support-drawer-head">
    <div>
     <h2>Conversa com a loja</h2>
     <p>Salva na sua conta, sem preencher nome e contato.</p>
    </div>
    <button type="button" ref={closeRef} className="icon-close"
     aria-label="Fechar conversa" onClick={onClose}>✕</button>
   </div>
   {msg&&<p className="notice" role="status">{msg}</p>}
   {auth==='loading'&&<p>Carregando…</p>}
   {auth==='out'&&<div className="support-login">
    {origin&&<p className="support-origin">Pergunta que não resolveu: <b>{origin.question}</b></p>}
    <p>Para conversar com a loja, entre ou crie sua conta. Assim a conversa fica salva para você voltar e ler a resposta depois.</p>
    <button type="button" className="btn" onClick={askLogin}>Entrar ou criar conta</button>
    <p>Se preferir, o WhatsApp da loja continua no rodapé do site.</p>
   </div>}
   {auth==='in'&&<>
    {!selected&&!composing&&<div className="support-list">
     <p>Olá, {userName.split(' ')[0]}. Suas conversas ficam guardadas aqui.</p>
     {threads.length===0&&<p>Você ainda não tem conversas com a loja.</p>}
     {threads.map(t=><button type="button" key={t.id} className="support-list-item"
       onClick={()=>setSelectedId(t.id)}>
      <span>
       <b>{t.faqQuestion||'Conversa com a loja'}</b>
       <small>{t.status==='OPEN'?'Aguardando resposta':'Respondida'} · {new Date(t.updatedAt).toLocaleString('pt-BR')}</small>
      </span>
      <span aria-hidden="true">›</span>
     </button>)}
     <button type="button" className="btn support-new" onClick={()=>setComposing(true)}>
      Nova conversa
     </button>
    </div>}
    {composing&&!selected&&<form onSubmit={start} className="support-compose">
     {origin
      ?<p className="support-origin">Você veio da pergunta: <b>{origin.question}</b><br/>
        <small>A loja verá essa origem junto com sua mensagem.</small></p>
      :<p>Conte o que você precisa. A resposta aparece nesta conversa, salva na sua conta.</p>}
     <label>Sua dúvida
      <textarea required rows={5} maxLength={2000} autoFocus
       placeholder="Ex.: O frete para o interior muda se eu comprar dois itens juntos?"
       value={draft} onChange={e=>setDraft(e.target.value)}/>
     </label>
     <div className="row">
      <button className="btn" disabled={sending}>{sending?'Enviando…':'Enviar para a loja'}</button>
      {threads.length>0&&<button type="button" className="chip"
       onClick={()=>{setComposing(false);setDraft('')}}>Ver minhas conversas</button>}
     </div>
    </form>}
    {selected&&<div className="support-thread">
     <button type="button" className="support-back" onClick={()=>setSelectedId(null)}>
      ‹ Minhas conversas
     </button>
     {selected.faqQuestion&&<p className="support-origin">
      Origem: <b>{selected.faqQuestion}</b>
     </p>}
     <div className="support-messages" ref={listRef} aria-live="polite">
      {bubbles.map(b=><div key={b.id}
        className={`support-bubble ${b.author==='ADMIN'?'admin':'visitor'}`}>
       <small>{b.author==='ADMIN'?'Giga Tech':'Você'} · {new Date(b.createdAt).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</small>
       <p>{b.body}</p>
      </div>)}
      {selected.replies.every(r=>r.author!=='ADMIN')&&
       <p className="support-waiting">Mensagem recebida. Respondemos aqui mesmo; você pode fechar e voltar depois pela sua conta.</p>}
     </div>
     <form onSubmit={send} className="support-send">
      <input required maxLength={2000} placeholder="Escreva sua mensagem..."
       value={draft} onChange={e=>setDraft(e.target.value)} aria-label="Sua mensagem"/>
      <button className="btn" disabled={sending}>{sending?'…':'Enviar'}</button>
     </form>
    </div>}
   </>}
  </aside>
 </>;
}

// Balão flutuante discreto (pedido Douglas 2026-12-20): pequeno, sem
// popup automático; abre o mesmo drawer. Badge = conversas ANSWERED
// (resposta da loja aguardando leitura), via API existente, sem migration.
export function SupportFloat(){
 const [open,setOpen]=useState(false);
 const [unread,setUnread]=useState(0);
 useEffect(()=>{
  let alive=true;
  const check=async()=>{
   try{
    const r=await fetch('/api/support',{cache:'no-store'});
    if(!r.ok){if(alive)setUnread(0);return}
    const rows=await r.json();
    if(alive&&Array.isArray(rows))
     setUnread(rows.filter((t:Thread)=>t.status==='ANSWERED').length);
   }catch{}
  };
  check();const timer=setInterval(check,30000);
  return()=>{alive=false;clearInterval(timer)};
 },[open]);
 return <>
  <button type="button" className="support-float"
   aria-label={unread?`Abrir conversa com a loja (${unread} resposta${unread>1?'s':''} nova${unread>1?'s':''})`:'Abrir conversa com a loja'}
   aria-haspopup="dialog" aria-expanded={open}
   onClick={()=>setOpen(true)}>
   <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3C6.5 3 2 6.9 2 11.7c0 2.7 1.4 5.1 3.7 6.6-.1 1-.5 2.4-1.2 3.4 0 0 2.8-.3 4.7-1.6.9.2 1.8.3 2.8.3 5.5 0 10-3.9 10-8.7S17.5 3 12 3Z"/></svg>
   {unread>0&&<span className="support-float-badge" aria-hidden="true">{unread>9?'9+':unread}</span>}
  </button>
  <SupportChatDrawer open={open} origin={null} onClose={()=>setOpen(false)}/>
 </>;
}
