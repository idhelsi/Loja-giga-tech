'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {useStore} from '@/lib/store';
import {money} from '@/lib/product-types';
import {checkoutSchema} from '@/lib/validation';
import {
  normalizeZip,formatZip,formatWeight,SHIPPING_OPTION_LABELS,
  type ShippingOptionId,
} from '@/lib/shipping';
import {ShippingOptionsList,lookupCep,savedZip,rememberZip,useShippingQuote} from '@/components/shipping-calculator';

type Availability={mercado_pago:boolean;inter:boolean;onlinePaymentAvailable:boolean};
type Provider='mercado_pago'|'inter';

export default function Page(){
 const s=useStore();
 const [msg,setMsg]=useState('');
 const [pix,setPix]=useState('');
 const [sending,setSending]=useState(false);
 const [selectedOption,setOption]=useState<ShippingOptionId>('standard');
 const [zip,setZip]=useState('');
 const [street,setStreet]=useState('');
 const [district,setDistrict]=useState('');
 const [city,setCity]=useState('');
 const [state,setState]=useState('');
 const [cepMsg,setCepMsg]=useState('');
 const [availability,setAvailability]=useState<Availability|null>(null);
 const [provider,setProvider]=useState<Provider>('mercado_pago');
 const lastLookup=useRef('');

 const weightGrams=useMemo(
  ()=>s.items.reduce((sum,i)=>sum+(i.product.weightGrams??500)*i.qty,0),
  [s.items]);
 // Cotação viva pela API (configuração do banco); o servidor recalcula
 // de novo no fechamento, então nenhum valor daqui é confiado.
 const quotePayload=useMemo(()=>({
  items:s.items.map(i=>({productId:i.product.id,slug:i.product.slug,qty:i.qty})),
  weightGrams:weightGrams||500,
  subtotalCents:Math.round(s.total*100),
 }),[s.items,weightGrams,s.total]);
 const {quote,loading:quoteLoading,error:quoteError}=useShippingQuote(zip,quotePayload);
 // Se a opção escolhida sumir (retirada desligada, zona inativa...),
 // vale a primeira disponível, preferindo a econômica.
 const chosen=quote?.options.find(o=>o.id===selectedOption)
  ||quote?.options.find(o=>o.id==='standard')||quote?.options[0];
 const option=chosen?.id??selectedOption;
 const shippingCents=chosen?.cents??0;
 const total=s.total+shippingCents/100;
 const freeAbove=quote?.freeShippingAboveCents??0;
 const missingForFree=freeAbove>0?freeAbove-Math.round(s.total*100):0;

 // Disponibilidade pública (só booleanos): sem pagamento online liberado,
 // a tela avisa e oferece o WhatsApp antes de pedir dados pessoais.
 useEffect(()=>{
  let alive=true;
  fetch('/api/checkout/availability',{cache:'no-store'})
   .then(r=>r.ok?r.json():null)
   .then((d:Availability|null)=>{
    if(!alive)return;
    const next=d||{mercado_pago:false,inter:false,onlinePaymentAvailable:false};
    setAvailability(next);
    if(!next.mercado_pago&&next.inter)setProvider('inter');
   })
   .catch(()=>{if(alive)setAvailability({mercado_pago:false,inter:false,onlinePaymentAvailable:false})});
  return()=>{alive=false};
 },[]);

 // CEP já calculado na página do produto entra preenchido aqui.
 useEffect(()=>{
  const saved=savedZip();if(!saved)return;
  const raf=requestAnimationFrame(()=>setZip(formatZip(saved)));
  return()=>cancelAnimationFrame(raf);
 },[]);

 // ViaCEP preenche cidade/UF/rua/bairro; se falhar, preenche na mão.
 // O frete não depende disso: a zona vem da faixa do CEP.
 useEffect(()=>{
  const d=normalizeZip(zip);
  if(!d||lastLookup.current===d)return;
  lastLookup.current=d;
  rememberZip(d);
  let alive=true;
  lookupCep(d).then(info=>{
   if(!alive)return;
   if(info){
    setCepMsg(`📍 ${info.city}/${info.state} — confira rua, número e bairro.`);
    if(info.street)setStreet(v=>v||info.street);
    if(info.district)setDistrict(v=>v||info.district);
    setCity(info.city);setState(info.state);
   }else{
    setCepMsg('Não achei esse CEP no ViaCEP. Preencha cidade e UF na mão — o frete já foi calculado pela faixa do CEP.');
   }
  });
  return()=>{alive=false};
 },[zip]);

 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();
  if(sending||!availability?.[provider])return;
  if(option!=='pickup'&&!normalizeZip(zip)){
   setMsg('Informe o CEP de entrega para calcular o frete, ou escolha retirada na loja.');
   return;
  }
  if(!chosen){
   setMsg('Escolha uma forma de entrega disponível para o seu CEP.');
   return;
  }
  setSending(true);
  try{
   const f=new FormData(e.currentTarget);
   const addr={
    label:'Principal',
    recipient:String(f.get('recipient')||''),
    zip:formatZip(zip),
    street,number:String(f.get('number')||''),
    complement:String(f.get('complement')||'')||undefined,
    district,city,state,
   };
   // Só a opção de frete vai para o servidor; o valor ele recalcula lá
   // com o peso real dos produtos. Nada de preço de frete vindo daqui.
   const raw={
    provider,
    name:String(f.get('name')),email:String(f.get('email')),
    phone:String(f.get('phone')),shippingOption:option,
    notes:String(f.get('notes')||''),
    address:option==='pickup'?undefined:addr,
    saveAddress:option!=='pickup'&&f.get('saveAddress')==='on',
    items:s.items.map(i=>({productId:i.product.id,slug:i.product.slug,qty:i.qty})),
   };
   const v=checkoutSchema.safeParse(raw);
   if(!v.success){
    setMsg('Confira os campos: '+v.error.issues.map(i=>`${i.path.join('.')} (${i.message})`).join(', '));
    setSending(false);return;
   }
   const payload=v.data;
   const res=await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
   const data=await res.json();
   if(!res.ok){setMsg(data.message||'Erro');return}
   const order={
    id:data.orderId,createdAt:new Date().toISOString(),total:data.total,status:data.status,
    phone:payload.phone,deliveryMethod:SHIPPING_OPTION_LABELS[option],
    shippingCents:chosen.cents,shippingEta:chosen.etaLabel,
    shipZip:option==='pickup'?undefined:formatZip(zip),
    shipCity:option==='pickup'?undefined:city,
    shipState:option==='pickup'?undefined:state,
    items:s.items.map(i=>({name:i.product.name,qty:i.qty,price:i.product.price})),
    payment:data.provider,
   };
   s.saveOrder(order);
   setPix(data.pixCopyPaste||'');
   setMsg(data.message+' Pedido '+data.orderId);
   s.clear();
   if(data.checkoutUrl)window.location.href=data.checkoutUrl;
  }catch{
   setMsg('Erro de conexão. Confira em Meus pedidos antes de tentar de novo.');
  }finally{setSending(false)}
 }

 if(!availability){
  return <section className="panel"><h1>Checkout</h1><p>Verificando as formas de pagamento…</p></section>;
 }
 if(!availability.onlinePaymentAvailable){
  return <section className="panel">
   <h1>Checkout</h1>
   <p>Subtotal dos produtos: {money(s.total)}{chosen?` · Frete estimado: ${shippingCents===0?'Grátis':money(shippingCents/100)} · Total estimado: ${money(total)}`:''}</p>
   <p className="notice">O pagamento online ainda não está liberado. Finalize sua compra pelo WhatsApp da loja — nenhum dado de pagamento é pedido aqui.</p>
   <p><a className="btn" href="https://wa.me/5595981076408" target="_blank" rel="noreferrer">Finalizar pelo WhatsApp</a></p>
  </section>;
 }

 return <section className="panel">
  <h1>Checkout</h1>
  <p>Mercado Pago Pix/cartão ou Inter Pix PJ.</p>
  <form onSubmit={submit}>
   <label>Pagamento
    <select name="provider" value={provider} onChange={e=>setProvider(e.target.value as Provider)}>
     <option value="mercado_pago" disabled={!availability.mercado_pago}>Mercado Pago — Pix ou cartão</option>
     <option value="inter" disabled={!availability.inter}>Inter Pix PJ</option>
    </select>
   </label>
   <label>Nome<input name="name" required/></label>
   <label>E-mail<input name="email" type="email" required/></label>
   <label>Telefone / WhatsApp<input name="phone" type="tel" required placeholder="(95) 99999-9999"/></label>

   <fieldset className="shipping-box">
    <legend>Forma de entrega</legend>
    <p className="ship-hint">Peso total do carrinho: {formatWeight(weightGrams)}. O frete depende do CEP e do peso.</p>
    {missingForFree>0&&<p className="ship-place">Faltam {money(missingForFree/100)} em produtos para o frete econômico sair grátis.</p>}
    <label>CEP de entrega
     <input name="zip" inputMode="numeric" autoComplete="postal-code" placeholder="69300-000"
      value={zip} onChange={e=>setZip(e.target.value)}/>
    </label>
    {cepMsg&&<p className="ship-place" role="status">{cepMsg}</p>}
    {quoteError&&<p className="ship-hint" role="status">{quoteError}</p>}
    {quoteLoading&&!quote
     ? <p className="ship-hint">Calculando o frete…</p>
     : <ShippingOptionsList quote={quote} zip={zip} selected={option} onSelect={setOption}/>}
   </fieldset>

   {option!=='pickup'&&<fieldset>
    <legend>Endereço de entrega</legend>
    <label>Destinatário<input name="recipient" required/></label>
    <label>Rua<input name="street" required value={street} onChange={e=>setStreet(e.target.value)}/></label>
    <label>Número<input name="number" required/></label>
    <label>Complemento<input name="complement"/></label>
    <label>Bairro<input name="district" required value={district} onChange={e=>setDistrict(e.target.value)}/></label>
    <label>Cidade<input name="city" required value={city} onChange={e=>setCity(e.target.value)}/></label>
    <label>UF<input name="state" required maxLength={2} value={state} onChange={e=>setState(e.target.value.toUpperCase())}/></label>
    <label><input type="checkbox" name="saveAddress" style={{width:'auto'}}/> Salvar endereço na minha conta</label>
   </fieldset>}

   <label>Observações<textarea name="notes"/></label>
   <p className="ship-hint">Nunca compartilhe sua senha — a Giga Tech nunca pede senha por WhatsApp ou e-mail.</p>

   <div className="ship-totals" aria-label="Resumo de valores">
    <div className="line"><span>Subtotal dos produtos</span><span>{money(s.total)}</span></div>
    <div className="line"><span>Frete — {SHIPPING_OPTION_LABELS[option]}{option!=='pickup'&&quote?.zoneLabel?` (${quote.zoneLabel})`:''}</span>
     <span>{!chosen?'informe o CEP':shippingCents===0?'Grátis':money(shippingCents/100)}</span></div>
    <div className="line ship-total"><span>Total</span><span>{money(total)}</span></div>
   </div>

   <button className="btn" disabled={!s.items.length||sending||!chosen||!availability[provider]}>
    {sending?'Enviando...':`Finalizar pedido · ${money(total)}`}
   </button>
  </form>
  {msg&&<p className="notice">{msg}<br/>{pix}</p>}
 </section>;
}
