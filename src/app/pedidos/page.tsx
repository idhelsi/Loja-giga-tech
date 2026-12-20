'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {useStore} from '@/lib/store';
import {money} from '@/lib/product-types';
import {formatZip,formatWeight} from '@/lib/shipping';

type ApiOrder={
 code:string;status:string;subtotalCents?:number;shippingCents?:number;
 shippingMethod?:string;shippingEta?:string;shippingWeightGrams?:number;
 shipZip?:string;shipCity?:string;shipState?:string;totalCents:number;
 phone?:string;deliveryMethod?:string;items:{quantity:number;productName:string}[];
};

const DELIVERY_METHODS=[
 'Retirada na loja','Entrega econômica','Entrega expressa',
 // pedidos antigos, de antes do frete por tabela:
 'Entrega combinada','Retirada combinada','Envio a combinar',
];

// Pedidos antigos (antes da correção) podem trazer valores legados nas
// colunas reaproveitadas; só exibimos o que for telefone/forma de entrega
// de verdade, para nunca mostrar resquício de jogo nem quebrar a tela.
function contactLine(phone?:string,deliveryMethod?:string){
 const parts:string[]=[];
 if(deliveryMethod&&DELIVERY_METHODS.includes(deliveryMethod))parts.push(deliveryMethod);
 if(phone&&(phone.replace(/\D/g,'').length>=8))parts.push(`WhatsApp ${phone}`);
 return parts.join(' · ');
}

function shippingLine(o:{
 shippingCents?:number;shippingEta?:string;shippingWeightGrams?:number;
 shipZip?:string;shipCity?:string;shipState?:string;
}){
 const parts:string[]=[];
 if(typeof o.shippingCents==='number')parts.push(o.shippingCents===0?'Frete grátis':`Frete ${money(o.shippingCents/100)}`);
 if(o.shipZip)parts.push(`CEP ${formatZip(o.shipZip)}${o.shipCity?` · ${o.shipCity}/${o.shipState||''}`:''}`);
 if(o.shippingWeightGrams)parts.push(formatWeight(o.shippingWeightGrams));
 if(o.shippingEta)parts.push(`prazo: ${o.shippingEta}`);
 return parts.join(' · ');
}

type Conversation={id:string;status:string;faqQuestion:string|null;updatedAt:string;message:string};

export default function Page(){
 const {orders}=useStore();
 const [api,setApi]=useState<ApiOrder[]>([]);
 const [conversations,setConversations]=useState<Conversation[]>([]);
 useEffect(()=>{fetch('/api/orders').then(r=>r.ok?r.json():[]).then(setApi).catch(()=>{});
  fetch('/api/support').then(r=>r.ok?r.json():[]).then(d=>setConversations(Array.isArray(d)?d:[])).catch(()=>{})},[]);
 return <section className="panel"><h1>Meus pedidos</h1>
  {api.length>0&&<><h2>Pedidos da conta</h2>{api.map(o=>{
   const line=contactLine(o.phone,o.deliveryMethod);
   const ship=shippingLine(o);
   return <div className="line" key={o.code}>
    <span><b>{o.code}</b><br/>{line&&<>{line}<br/></>}{ship&&<>{ship}<br/></>}
     {o.items.map(i=>`${i.quantity}x ${i.productName}`).join(', ')}</span>
    <span>{money(o.totalCents/100)}<br/>{o.status}
     {typeof o.subtotalCents==='number'&&typeof o.shippingCents==='number'&&o.shippingCents>0&&
      <><br/><small>produtos {money(o.subtotalCents/100)} + frete {money(o.shippingCents/100)}</small></>}
    </span></div>})}</>}
  {!api.length&&!orders.length&&<p>Nenhum pedido ainda. Faça login para ver pedidos da conta.</p>}
  {conversations.length>0&&<><h2>Minhas conversas com a loja</h2>
   {conversations.map(c=><div className="line" key={c.id}>
    <span><Link href={`/duvidas?conversa=${c.id}`}><b>{c.faqQuestion||'Conversa com a loja'}</b></Link>
     <br/>{c.message.slice(0,120)}{c.message.length>120?'…':''}</span>
    <span>{c.status==='OPEN'?'Aguardando resposta':'Respondida'}<br/>
     <small>{new Date(c.updatedAt).toLocaleString('pt-BR')}</small></span>
   </div>)}</>}
  {orders.map(o=>{
   const line=contactLine(o.phone,o.deliveryMethod);
   const ship=shippingLine(o);
   return <div className="line" key={o.id}>
    <span><b>{o.id}</b><br/>{line&&<>{line}<br/></>}{ship&&<>{ship}<br/></>}
     {o.items.map(i=>`${i.qty}x ${i.name}`).join(', ')}</span>
    <span>{money(o.total)}<br/>{o.status}</span></div>})}
 </section>;
}
