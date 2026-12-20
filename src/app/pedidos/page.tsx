'use client';
import {useEffect,useState} from 'react';
import {useStore} from '@/lib/store';
import {money} from '@/lib/product-types';

type ApiOrder={code:string;status:string;totalCents:number;phone?:string;deliveryMethod?:string;items:{quantity:number;productName:string}[]};

const DELIVERY_METHODS=['Entrega combinada','Retirada combinada','Envio a combinar'];

// Pedidos antigos (antes da correção) podem trazer valores legados nas
// colunas reaproveitadas; só exibimos o que for telefone/forma de entrega
// de verdade, para nunca mostrar resquício de jogo nem quebrar a tela.
function contactLine(phone?:string,deliveryMethod?:string){
 const parts:string[]=[];
 if(deliveryMethod&&DELIVERY_METHODS.includes(deliveryMethod))parts.push(deliveryMethod);
 if(phone&&(phone.replace(/\D/g,'').length>=8))parts.push(`WhatsApp ${phone}`);
 return parts.join(' · ');
}

export default function Page(){
 const {orders}=useStore();
 const [api,setApi]=useState<ApiOrder[]>([]);
 useEffect(()=>{fetch('/api/orders').then(r=>r.ok?r.json():[]).then(setApi).catch(()=>{})},[]);
 return <section className="panel"><h1>Meus pedidos</h1>
  {api.length>0&&<><h2>Pedidos da conta</h2>{api.map(o=>{const line=contactLine(o.phone,o.deliveryMethod);return <div className="line" key={o.code}>
   <span><b>{o.code}</b><br/>{line&&<>{line}<br/></>}{o.items.map(i=>`${i.quantity}x ${i.productName}`).join(', ')}</span>
   <span>{money(o.totalCents/100)}<br/>{o.status}</span></div>})}</>}
  {!api.length&&!orders.length&&<p>Nenhum pedido ainda. Faça login para ver pedidos da conta.</p>}
  {orders.map(o=>{const line=contactLine(o.phone,o.deliveryMethod);return <div className="line" key={o.id}>
   <span><b>{o.id}</b><br/>{line&&<>{line}<br/></>}{o.items.map(i=>`${i.qty}x ${i.name}`).join(', ')}</span>
   <span>{money(o.total)}<br/>{o.status}</span></div>})}
 </section>;
}
