'use client';
import Link from 'next/link';
import {useEffect,useMemo,useRef,useState} from 'react';
import {useStore} from '@/lib/store';
import {categoryLabels,money} from '@/lib/product-types';
import {checkoutSchema} from '@/lib/validation';
import {normalizePixDiscountPercent,pixDiscountCents,type PaymentMethod} from '@/lib/pix-discount';
import {
  normalizeZip,formatZip,formatWeight,SHIPPING_OPTION_LABELS,
  type ShippingOptionId,
} from '@/lib/shipping';
import {ShippingOptionsList,lookupCep,savedZip,rememberZip,useShippingQuote} from '@/components/shipping-calculator';

type Availability={mercado_pago:boolean;inter:boolean;onlinePaymentAvailable:boolean;pixDiscountPercent?:number};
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
 const [paymentMethod,setPaymentMethod]=useState<PaymentMethod>('pix');
 // Inter é só Pix: o método efetivo força Pix mesmo se "cartão" estava marcado.
 const effectiveMethod:PaymentMethod=provider==='inter'?'pix':paymentMethod;
 const pixPercent=normalizePixDiscountPercent(availability?.pixDiscountPercent);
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
 // Desconto Pix só nos produtos; frete entra cheio. Frete grátis segue
 // sobre o subtotal cheio (quotePayload/missingForFree usam s.total).
 const subtotalCents=Math.round(s.total*100);
 const discountCents=pixDiscountCents(subtotalCents,pixPercent,effectiveMethod);
 const total=(subtotalCents-discountCents+shippingCents)/100;
 const freeAbove=quote?.freeShippingAboveCents??0;
 const missingForFree=freeAbove>0?freeAbove-Math.round(s.total*100):0;

 // Disponibilidade pública (booleanos + % Pix): sem pagamento online liberado,
 // a tela avisa e oferece o WhatsApp antes de pedir dados pessoais.
 useEffect(()=>{
  let alive=true;
  fetch('/api/checkout/availability',{cache:'no-store'})
   .then(r=>r.ok?r.json():null)
   .then((d:Availability|null)=>{
    if(!alive)return;
    const next=d||{mercado_pago:false,inter:false,onlinePaymentAvailable:false,pixDiscountPercent:0};
    setAvailability(next);
    if(!next.mercado_pago&&next.inter)setProvider('inter');
   })
   .catch(()=>{if(alive)setAvailability({mercado_pago:false,inter:false,onlinePaymentAvailable:false,pixDiscountPercent:0})});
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
    provider,paymentMethod:effectiveMethod,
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

 const itemsCard=<section className="checkout-card" aria-label="Itens do carrinho">
  <div className="checkout-card-head"><h2>Produto</h2>
   {s.items.length>0&&<button type="button" className="checkout-clear" onClick={()=>s.clear()}>Limpar Carrinho</button>}
  </div>
  {!s.items.length&&<p>Seu carrinho está vazio. <Link href="/#catalogo">Ver o catálogo</Link></p>}
  {s.items.map(i=><article className="checkout-item" key={i.product.id}>
   <Link className="checkout-item-thumb" href={`/produto/${i.product.slug}`} aria-label={`Ver ${i.product.name}`}>
    {i.product.imageUrl?<img src={i.product.imageUrl} alt=""/>:<span aria-hidden="true">{i.product.icon||'◆'}</span>}
   </Link>
   <div className="checkout-item-info">
    <Link href={`/produto/${i.product.slug}`}>{i.product.name}</Link>
    <span className="checkout-item-meta">{i.product.categoryName||categoryLabels[i.product.category]}</span>
    <label className="cart-qty">Quantidade
     <input type="number" min="1" max={i.product.stock||99} value={i.qty}
      onChange={e=>s.setQty(i.product.id,Number(e.target.value))}/>
    </label>
   </div>
   <div className="checkout-item-side">
    {i.product.oldPrice&&i.product.oldPrice>i.product.price&&<s>{money(i.product.oldPrice*i.qty)}</s>}
    <strong>{money(i.product.price*i.qty)}</strong>
    <button type="button" className="cart-remove" onClick={()=>s.remove(i.product.id)}>Remover</button>
   </div>
  </article>)}
  <div className="checkout-summary" aria-label="Resumo de valores">
   <div className="line"><span>Subtotal dos produtos</span><span>{money(s.total)}</span></div>
   {discountCents>0&&<div className="line checkout-summary-discount"><span>Desconto Pix (-{pixPercent}% nos produtos)</span><span>-{money(discountCents/100)}</span></div>}
   <div className="line"><span>Frete — {SHIPPING_OPTION_LABELS[option]}{option!=='pickup'&&quote?.zoneLabel?` (${quote.zoneLabel})`:''}</span>
    <span>{!chosen?'informe o CEP':shippingCents===0?'Grátis':money(shippingCents/100)}</span></div>
   <div className="line checkout-summary-total"><span>Total estimado</span><span>{money(total)}</span></div>
  </div>
 </section>;

 // Frete por CEP/peso visível sem coletar endereço completo: só o CEP
 // (lembrado no navegador) e a opção de entrega escolhida.
 const shippingCard=<section className="checkout-card shipping-box" aria-label="Forma de entrega">
  <h2>Forma de entrega</h2>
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
 </section>;

 const paymentCard=(action:React.ReactNode)=><section className="checkout-card" aria-label="Formas de pagamento">
  <h2>Formas de Pagamento</h2>
  <div className="payment-methods" role="radiogroup" aria-label="Forma de pagamento">
   <div className={`payment-method${provider==='mercado_pago'?' selected':''}`}>
    <input type="radio" name="provider" value="mercado_pago" checked={provider==='mercado_pago'}
     disabled={!availability?.mercado_pago} onChange={()=>setProvider('mercado_pago')}
     aria-label="Mercado Pago"/>
    <span className="payment-method-body">
     <span className="payment-method-title">Mercado Pago — Pix ou cartão
      <span className={`payment-badge${availability?.mercado_pago?' available':''}`}>{availability?.mercado_pago?'Disponível':'Em breve'}</span></span>
     <p>Pague com Pix ou cartão pelo Mercado Pago quando o pagamento online estiver liberado.</p>
     <span className="payment-submethods" role="radiogroup" aria-label="Pix ou cartão no Mercado Pago">
      <label className="payment-submethod">
       <input type="radio" name="paymentMethod" value="pix" checked={effectiveMethod==='pix'}
        onChange={()=>{setProvider('mercado_pago');setPaymentMethod('pix')}}/>
       <span>Pix{pixPercent>0?` (-${pixPercent}% nos produtos)`:''}</span>
      </label>
      <label className="payment-submethod">
       <input type="radio" name="paymentMethod" value="card" checked={effectiveMethod==='card'}
        onChange={()=>{setProvider('mercado_pago');setPaymentMethod('card')}}/>
       <span>Cartão</span>
      </label>
     </span>
    </span>
   </div>
   <label className={`payment-method${provider==='inter'?' selected':''}${availability&&!availability.inter?' disabled':''}`}>
    <input type="radio" name="provider" value="inter" checked={provider==='inter'}
     disabled={!availability?.inter} onChange={()=>{setProvider('inter');setPaymentMethod('pix')}}/>
    <span className="payment-method-body">
     <span className="payment-method-title">Inter — Pix PJ
      <span className={`payment-badge${availability?.inter?' available':''}`}>{availability?.inter?'Disponível':'Em breve'}</span></span>
     <p>Pix pela conta PJ do Inter quando essa integração estiver liberada.{pixPercent>0?` Desconto de ${pixPercent}% nos produtos pagando no Pix.`:''}</p>
    </span>
   </label>
  </div>
  {action}
 </section>;

 const shell=(content:React.ReactNode)=><section className="checkout-shell">
  <div className="checkout-top"><h1>Meu Carrinho</h1>
   <Link className="checkout-continue" href="/#catalogo">Continuar Comprando</Link></div>
  {content}
  {msg&&<p className="notice" role="status">{msg}<br/>{pix}</p>}
 </section>;

 if(!availability){
  return shell(<div className="checkout-grid"><div>{itemsCard}{shippingCard}</div>
   <div className="checkout-payment-col">{paymentCard(<p className="checkout-note">Verificando as formas de pagamento…</p>)}</div></div>);
 }
 if(!availability.onlinePaymentAvailable){
  return shell(<div className="checkout-grid"><div>{itemsCard}{shippingCard}</div>
   <div className="checkout-payment-col">{paymentCard(<>
    <p className="checkout-note">O pagamento online ainda não está liberado. Finalize sua compra pelo WhatsApp da loja — nenhum dado de pagamento é pedido aqui.</p>
    <a className="btn checkout-main-action" href="https://wa.me/5595981076408" target="_blank" rel="noreferrer">Finalizar pelo WhatsApp</a>
    <p className="ship-hint">Nunca compartilhe sua senha — a Giga Tech nunca pede senha por WhatsApp ou e-mail.</p>
   </>)}</div></div>);
 }

 return shell(<form onSubmit={submit}><div className="checkout-grid">
  <div>{itemsCard}{shippingCard}
   <section className="checkout-card checkout-form-fields"><h2>Dados para a entrega</h2>
    <label>Nome<input name="name" required/></label>
    <label>E-mail<input name="email" type="email" required/></label>
    <label>Telefone / WhatsApp<input name="phone" type="tel" required placeholder="(95) 99999-9999"/></label>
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
   </section>
  </div>
  <div className="checkout-payment-col">{paymentCard(
   <button className="btn checkout-main-action" disabled={!s.items.length||sending||!chosen||!availability[provider]}>
    {sending?'Enviando...':`Finalizar pedido · ${money(total)}`}
   </button>)}
  </div>
 </div></form>);
}
