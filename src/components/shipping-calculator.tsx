'use client';
import {useEffect,useRef,useState} from 'react';
import {money} from '@/lib/product-types';
import {
  normalizeZip,formatZip,formatWeight,
  type ShippingOption,type ShippingOptionId,type ShippingZoneId,
} from '@/lib/shipping';

// CEP lembrado no navegador (estilo Shein/Amazon): calculou uma vez,
// a loja já mostra o frete nas próximas páginas. Só o CEP, nada pessoal.
const CEP_KEY='giga-cep';
export function savedZip():string{
  try{return normalizeZip(localStorage.getItem(CEP_KEY))}catch{return ''}
}
export function rememberZip(zip:string){
  const d=normalizeZip(zip);
  try{if(d)localStorage.setItem(CEP_KEY,d)}catch{/* sem storage, segue */}
}

export type CepInfo={zip:string;street:string;district:string;city:string;state:string};

// ViaCEP só preenche cidade/UF/rua/bairro para ajudar o cliente.
// A zona e o preço do frete NÃO dependem dele (tabela própria no
// servidor) — se o ViaCEP falhar, o cliente preenche na mão e o frete
// continua calculando igual.
export async function lookupCep(zip:string):Promise<CepInfo|null>{
  const d=normalizeZip(zip);
  if(!d)return null;
  try{
    const res=await fetch(`https://viacep.com.br/ws/${d}/json/`);
    if(!res.ok)return null;
    const j=await res.json().catch(()=>null);
    if(!j||j.erro)return null;
    return {
      zip:d,
      street:String(j.logradouro||''),
      district:String(j.bairro||''),
      city:String(j.localidade||''),
      state:String(j.uf||'').toUpperCase(),
    };
  }catch{return null}
}

export type ShippingQuote={
  zone:ShippingZoneId|null;
  zoneLabel:string|null;
  zoneActive:boolean;
  weightGrams:number;
  options:ShippingOption[];
  subtotalCents:number|null;
  freeShippingAboveCents:number;
  pickupEnabled:boolean;
};

export type QuotePayload={
  items?:{productId?:string;slug?:string;qty:number}[];
  weightGrams?:number;
  subtotalCents?:number;
};

// Cotação viva pela API: a configuração é a do banco (aba Entrega do
// admin) e, com itens, peso/subtotal reais vêm do servidor. O valor
// mostrado é exibição — no fechamento o checkout recalcula de novo.
export function useShippingQuote(zip:string,payload:QuotePayload){
  const [quote,setQuote]=useState<ShippingQuote|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const seq=useRef(0);
  const payloadKey=JSON.stringify(payload);
  useEffect(()=>{
    const id=++seq.current;
    const timer=setTimeout(async()=>{
      setLoading(true);
      try{
        const res=await fetch('/api/shipping/quote',{
          method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({zip,...JSON.parse(payloadKey)}),
        });
        const data=await res.json().catch(()=>null);
        if(seq.current!==id)return;
        if(!res.ok||!data||!Array.isArray(data.options)){
          setError(data?.message||'Não consegui calcular o frete agora. Tente de novo.');
          setQuote(null);
        }else{
          setError('');
          setQuote(data as ShippingQuote);
        }
      }catch{
        if(seq.current!==id)return;
        setError('Não consegui calcular o frete agora. Confira a conexão e tente de novo.');
        setQuote(null);
      }finally{
        if(seq.current===id)setLoading(false);
      }
    },350);
    return()=>clearTimeout(timer);
  },[zip,payloadKey]);
  return {quote,loading,error};
}

export function ShippingOptionsList({quote,zip,selected,onSelect}:{
  quote:ShippingQuote|null;zip:string;
  selected?:ShippingOptionId;onSelect?:(id:ShippingOptionId)=>void;
}){
  const options=quote?.options??[];
  return <div className="ship-options" role={onSelect?'radiogroup':undefined} aria-label="Opções de entrega">
    {options.map(o=>{
      const body=<>
        <span className="ship-option-main">
          <b>{o.label}</b>
          <small>{o.zoneLabel?`${o.zoneLabel} · `:''}{o.etaLabel}</small>
        </span>
        <span className="ship-option-price">{o.cents===0?'Grátis':money(o.cents/100)}</span>
      </>;
      return onSelect
        ? <label key={o.id} className={`ship-option${selected===o.id?' selected':''}`}>
            <input type="radio" name="shippingOption" value={o.id}
              checked={selected===o.id} onChange={()=>onSelect(o.id)}/>
            {body}
          </label>
        : <div key={o.id} className="ship-option">{body}</div>;
    })}
    {quote&&!quote.zone&&<p className="ship-hint">
      Informe seu CEP para ver o frete e o prazo de entrega.
      {quote.pickupEnabled?' Retirada na loja é grátis.':''}
    </p>}
    {quote&&quote.zone&&!quote.zoneActive&&<p className="ship-hint" role="status">
      Entrega indisponível para este CEP no momento
      {quote.pickupEnabled?' — mas a retirada na loja está liberada.':'. Fale com a gente no WhatsApp.'}
    </p>}
    {zip&&!normalizeZip(zip)&&<p className="ship-hint">Digite um CEP com 8 números. Ex.: 69300-000</p>}
  </div>;
}

// Calculador da página do produto: frete daquele item (1 unidade),
// cotado pela API com o peso/subtotal reais do produto no banco.
export function ShippingCalculator({slug,weightGrams,priceCents}:{
  slug:string;weightGrams:number;priceCents:number;
}){
  const [zip,setZip]=useState('');
  const [place,setPlace]=useState('');
  const [msg,setMsg]=useState('');
  const [busy,setBusy]=useState(false);
  const valid=!!normalizeZip(zip);
  const {quote,loading,error}=useShippingQuote(zip,{
    items:[{slug,qty:1}],weightGrams,subtotalCents:priceCents,
  });

  useEffect(()=>{
    const saved=savedZip();
    if(!saved)return;
    const raf=requestAnimationFrame(()=>setZip(formatZip(saved)));
    lookupCep(saved).then(info=>{if(info)setPlace(`${info.city}/${info.state}`)});
    return()=>cancelAnimationFrame(raf);
  },[]);

  async function calc(e?:React.FormEvent){
    e?.preventDefault();
    if(!valid){setMsg('Digite um CEP com 8 números. Ex.: 69300-000');return}
    setBusy(true);setMsg('');
    rememberZip(zip);
    const info=await lookupCep(zip);
    setBusy(false);
    if(info)setPlace(`${info.city}/${info.state}`);
    else{setPlace('');setMsg('Não achei esse CEP no ViaCEP, mas o frete abaixo vale pela faixa do CEP. Confira os números.')}
  }

  return <div className="shipping-box">
    <h2>🚚 Calcular frete e prazo</h2>
    <p className="ship-hint">Peso deste item: {formatWeight(weightGrams)} · frete pela nossa tabela, conforme o CEP e o peso.</p>
    <form className="ship-cep-form" onSubmit={calc}>
      <label>Seu CEP
        <input inputMode="numeric" autoComplete="postal-code" placeholder="69300-000"
          value={zip} onChange={e=>setZip(e.target.value)} aria-label="Seu CEP"/>
      </label>
      <button type="submit" className="btn" disabled={busy}>{busy?'Calculando…':'Calcular'}</button>
    </form>
    {place&&valid&&<p className="ship-place">📍 Entrega para {place} · CEP {formatZip(zip)}</p>}
    {msg&&<p className="ship-hint" role="status">{msg}</p>}
    {error&&<p className="ship-hint" role="status">{error}</p>}
    {loading&&!quote
      ? <p className="ship-hint">Calculando o frete…</p>
      : <ShippingOptionsList quote={quote} zip={zip}/>}
    <p className="ship-hint">No checkout o frete é recalculado com o peso total do carrinho. Nunca compartilhe sua senha.</p>
  </div>;
}
