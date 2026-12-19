'use client';
import {useState} from 'react';
import {RatingStars} from './rating-stars';
import {reviewSchema} from '@/lib/validation';
export type ReviewItem={id:string;name:string;rating:number;comment:string;createdAt:string};
export function ProductReviews({slug,initial,average,count}:{slug:string;initial:ReviewItem[];average?:number;count?:number}){
 const [reviews,setReviews]=useState(initial);
 const [name,setName]=useState('');const [rating,setRating]=useState(5);const [comment,setComment]=useState('');
 const [msg,setMsg]=useState('');const [busy,setBusy]=useState(false);
 const total=count??reviews.length;
 const avg=reviews.length?reviews.reduce((a,r)=>a+r.rating,0)/reviews.length:(average||0);
 async function submit(e:React.FormEvent){e.preventDefault();setMsg('');
  const parsed=reviewSchema.safeParse({slug,name:name||undefined,rating,comment:comment||undefined});
  if(!parsed.success){setMsg('Confira a nota e os campos.');return}
  setBusy(true);
  try{const r=await fetch('/api/reviews',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(parsed.data)});
   const d=await r.json().catch(()=>({}));
   if(r.ok){setReviews(rs=>[d.review,...rs]);setComment('');setMsg('✅ Avaliação publicada. Obrigado!')}
   else setMsg(d.message||'Erro ao avaliar. Tente de novo.')}
  catch{setMsg('Erro de conexão ao avaliar.')}finally{setBusy(false)}}
 return <section className="reviews"><h2>Avaliações</h2>
  <RatingStars average={avg} count={total}/>
  {reviews.length===0&&<p>Ainda sem avaliações. Seja o primeiro a avaliar.</p>}
  {reviews.map(r=><article className="review" key={r.id}>
   <RatingStars average={r.rating} count={1}/><b>{r.name}</b>
   <small>{new Date(r.createdAt).toLocaleDateString('pt-BR')}</small>
   {r.comment&&<p>{r.comment}</p>}</article>)}
  <form onSubmit={submit}><h3>Avaliar este produto</h3>
   <div className="star-picker" role="radiogroup" aria-label="Nota de 1 a 5 estrelas">
    {[1,2,3,4,5].map(i=><button type="button" key={i} role="radio" aria-checked={rating===i}
     aria-label={`${i} estrela${i>1?'s':''}`} className={i<=rating?'star on':'star'}
     onClick={()=>setRating(i)}>★</button>)}
    <span>{rating}/5</span></div>
   <label>Seu nome (opcional)<input value={name} maxLength={100} onChange={e=>setName(e.target.value)} placeholder="Se estiver logado, usamos seu nome"/></label>
   <label>Comentário (opcional)<textarea rows={3} maxLength={1000} value={comment} onChange={e=>setComment(e.target.value)} placeholder="O produto é bom? Foi bem feito?"/></label>
   <input type="text" name="website" tabIndex={-1} autoComplete="off" style={{display:'none'}} aria-hidden="true"/>
   <button className="btn" disabled={busy}>{busy?'Enviando...':'Publicar avaliação'}</button>
   {msg&&<p className="notice">{msg}</p>}</form></section>;
}
