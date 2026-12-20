'use client';
import {useEffect,useMemo,useState} from 'react';
import {
  SupportChatDrawer,
  takeSupportIntent,
  type SupportOrigin,
} from './support-chat';

type Faq={id:string;question:string;answer:string;sortOrder:number};

// /duvidas: primeiro as perguntas frequentes cadastradas no admin.
// O chat só aparece como link discreto para quem não achou a resposta.
export function SupportFaq(){
 const [faqs,setFaqs]=useState<Faq[]>([]);
 const [loading,setLoading]=useState(true);
 const [query,setQuery]=useState('');
 const [openId,setOpenId]=useState<string|null>(null);
 const [chatOpen,setChatOpen]=useState(false);
 const [origin,setOrigin]=useState<SupportOrigin>(null);
 const [threadId,setThreadId]=useState<string|null>(null);

 useEffect(()=>{
  let alive=true;
  fetch('/api/faq',{cache:'no-store'})
   .then(r=>r.ok?r.json():[])
   .then(rows=>{if(alive)setFaqs(Array.isArray(rows)?rows:[])})
   .catch(()=>{if(alive)setFaqs([])})
   .finally(()=>{if(alive)setLoading(false)});

  const intentTimer=setTimeout(()=>{
   const params=new URLSearchParams(window.location.search);
   const conversa=params.get('conversa');
   if(conversa){
    setThreadId(conversa);
    setOrigin(null);
    setChatOpen(true);
    return;
   }
   const pending=takeSupportIntent();
   if(pending){
    setOrigin(pending.origin);
    setThreadId(pending.threadId);
    setChatOpen(true);
   }
  },0);
  return()=>{alive=false;clearTimeout(intentTimer)};
 },[]);

 const filtered=useMemo(()=>{
  const q=query.trim().toLowerCase();
  if(!q)return faqs;
  return faqs.filter(f=>
   f.question.toLowerCase().includes(q)||f.answer.toLowerCase().includes(q));
 },[faqs,query]);

 function ask(faq:Faq|null){
  setOrigin(faq?{id:faq.id,question:faq.question}:null);
  setThreadId(null);
  setChatOpen(true);
 }

 return <>
  <div className="faq-tools">
   <label>
    <span className="sr-only">Buscar nas perguntas frequentes</span>
    <input type="search" placeholder="Buscar dúvida… ex.: frete, retirada, pagamento"
     value={query} onChange={e=>setQuery(e.target.value)}/>
   </label>
  </div>

  {loading&&<p>Carregando perguntas…</p>}
  {!loading&&filtered.length===0&&
   <p>Nenhuma pergunta encontrada para essa busca.</p>}

  <div className="faq-list">
   {filtered.map(faq=>{
    const expanded=openId===faq.id;
    return <article className="faq-item" key={faq.id}>
     <h2>
      <button type="button" className="faq-question"
       aria-expanded={expanded}
       aria-controls={`faq-answer-${faq.id}`}
       onClick={()=>setOpenId(expanded?null:faq.id)}>
       <span>{faq.question}</span>
       <span aria-hidden="true">{expanded?'−':'+'}</span>
      </button>
     </h2>
     {expanded&&<div className="faq-answer" id={`faq-answer-${faq.id}`}>
      <p>{faq.answer}</p>
      <button type="button" className="support-discreet" onClick={()=>ask(faq)}>
       Ainda ficou alguma dúvida?
      </button>
     </div>}
    </article>;
   })}
  </div>

  <p className="faq-still">
   Não achou sua resposta?{' '}
   <button type="button" className="support-discreet" onClick={()=>ask(null)}>
    Ainda ficou alguma dúvida?
   </button>
  </p>

  <SupportChatDrawer
   open={chatOpen}
   origin={origin}
   initialThreadId={threadId}
   onClose={()=>setChatOpen(false)}
  />
 </>;
}
