'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {money,type Product} from '@/lib/product-types';
import {SHIPPING_ZONE_IDS,type ShippingConfigData,type ShippingZoneId} from '@/lib/shipping';
import {SOCIAL_NETWORKS,type SocialKey,type SocialLinks} from '@/lib/social-links';
type Form={name:string;slug:string;description:string;categorySlug:string;categoryName:string;price:string;oldPrice:string;stock:string;weightGrams:string;widthCm:string;heightCm:string;depthCm:string;imageUrl:string;icon:string;badge:string;delivery:string;status:string;featured:boolean};
type Review={id:string;name:string;rating:number;comment:string;approved:boolean;createdAt:string;productName:string};
type SupportThread={id:string;name:string;contact:string;customer?:{id:string;name:string;email:string}|null;legacyVisitor?:boolean;faqQuestion?:string|null;message:string;status:string;createdAt:string;replies:{id:string;author:string;body:string;createdAt:string}[]};
type Faq={id:string;slug:string;question:string;answer:string;sortOrder:number;active:boolean;createdAt:string;updatedAt:string};
type FaqForm={question:string;answer:string;sortOrder:string;active:boolean};
type OrderItem={quantity?:number;productName?:string};
type Order={id?:string;code?:string;status?:string;subtotalCents?:number;discountCents?:number;pixDiscountPercent?:number;shippingCents?:number;shippingMethod?:string;shippingZone?:string;shippingEta?:string;shippingWeightGrams?:number;shipZip?:string;shipCity?:string;shipState?:string;totalCents?:number;customerName?:string;customerEmail?:string;phone?:string;deliveryMethod?:string;createdAt?:string;customer?:{name?:string;email?:string}|null;items?:OrderItem[]};
type Tab='produtos'|'pedidos'|'avaliacoes'|'entrega'|'pagamento'|'redes'|'perguntas'|'duvidas';
type ZoneForm={label:string;base:string;extra:string;stdMin:string;stdMax:string;expMin:string;expMax:string;active:boolean};
type ShipForm={pickupEnabled:boolean;freeAbove:string;expressPercent:string;zones:Record<ShippingZoneId,ZoneForm>};
const centsToReais=(c:number)=>(c/100).toFixed(2).replace('.',',');
const reaisToCents=(v:string)=>Math.round((Number(v.replace(/\./g,'').replace(',','.'))||0)*100);
const shipFormFrom=(cfg:ShippingConfigData):ShipForm=>({
 pickupEnabled:cfg.pickupEnabled,
 freeAbove:cfg.freeShippingAboveCents?centsToReais(cfg.freeShippingAboveCents):'',
 expressPercent:String(cfg.expressPercent),
 zones:Object.fromEntries(SHIPPING_ZONE_IDS.map(id=>{const z=cfg.zones[id];return[id,{
  label:z.label,base:centsToReais(z.baseCents),extra:centsToReais(z.extraKgCents),
  stdMin:String(z.standardDays[0]),stdMax:String(z.standardDays[1]),
  expMin:String(z.expressDays[0]),expMax:String(z.expressDays[1]),active:z.active}]})) as Record<ShippingZoneId,ZoneForm>,
});
const PAGE_SIZE=10;
const TOKEN_KEY='giga-admin-token';
const HAS_SUPPORT=true;
const cats: [string,string][]=[['relogios','Relógios'],['smartwatches','Smartwatches'],['audio','Áudio'],['beleza','Beleza'],['automotivo','Automotivo']];
const emptyFaq:FaqForm={question:'',answer:'',sortOrder:'0',active:true};
const empty:Form={name:'',slug:'',description:'',categorySlug:'relogios',categoryName:'Relógios',price:'',oldPrice:'',stock:'1',weightGrams:'500',widthCm:'',heightCm:'',depthCm:'',imageUrl:'',icon:'◆',badge:'',delivery:'Entrega combinada',status:'DRAFT',featured:false};
const slugify=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const statusLabel=(s?:string)=>s==='ACTIVE'?'Publicado':s==='DRAFT'?'Rascunho':'Arquivado';
const statusClass=(s?:string)=>s==='ACTIVE'?'is-active':s==='DRAFT'?'is-draft':'is-archived';

function Pager({page,total,onPage,label}:{page:number;total:number;onPage:(p:number)=>void;label:string}){
 const pageCount=Math.max(1,Math.ceil(total/PAGE_SIZE));
 const nums:number[]=[];
 for(let i=1;i<=pageCount;i++){if(i===1||i===pageCount||Math.abs(i-page)<=2)nums.push(i)}
 return <div className="admin-pager">
  <span><b>{total}</b> {total===1?'resultado':'resultados'} · Mostrar: {PAGE_SIZE}</span>
  <span className="admin-pager-btns">
   <button type="button" className="admin-page-btn" aria-label={`Página anterior de ${label}`} disabled={page<=1} onClick={()=>onPage(page-1)}>‹</button>
   {nums.map((n,i)=><span key={n}>{i>0&&nums[i-1]<n-1&&<span className="admin-page-ellipsis">…</span>}<button type="button" className={`admin-page-btn${n===page?' active':''}`} aria-label={`Página ${n} de ${label}`} aria-current={n===page?'page':undefined} onClick={()=>onPage(n)}>{n}</button></span>)}
   <button type="button" className="admin-page-btn" aria-label={`Próxima página de ${label}`} disabled={page>=pageCount} onClick={()=>onPage(page+1)}>›</button>
  </span>
 </div>;
}
const pageSlice=<T,>(items:T[],page:number)=>{const pageCount=Math.max(1,Math.ceil(items.length/PAGE_SIZE));const safe=Math.min(page,pageCount);return{safe,items:items.slice((safe-1)*PAGE_SIZE,safe*PAGE_SIZE)}};

export default function Page(){
 const [token,setToken]=useState(()=>typeof window==='undefined'?'':sessionStorage.getItem(TOKEN_KEY)||'');
 const [active,setActive]=useState(false);
 const [checking,setChecking]=useState(()=>typeof window!=='undefined'&&!!sessionStorage.getItem(TOKEN_KEY));
 const [tab,setTab]=useState<Tab>('produtos');
 const [products,setProducts]=useState<Product[]>([]);const [orders,setOrders]=useState<Order[]>([]);const [reviews,setReviews]=useState<Review[]>([]);
 const [support,setSupport]=useState<SupportThread[]>([]);const [replyDraft,setReplyDraft]=useState<Record<string,string>>({});
 const [shipForm,setShipForm]=useState<ShipForm|null>(null);const [shipMsg,setShipMsg]=useState('');const [shipSaving,setShipSaving]=useState(false);
 const [pixPercent,setPixPercent]=useState<string|null>(null);const [pixMsg,setPixMsg]=useState('');const [pixSaving,setPixSaving]=useState(false);
 const [social,setSocial]=useState<SocialLinks|null>(null);const [socialMsg,setSocialMsg]=useState('');const [socialSaving,setSocialSaving]=useState(false);
 const [faqs,setFaqs]=useState<Faq[]>([]);const [faqForm,setFaqForm]=useState<FaqForm>(emptyFaq);const [editingFaq,setEditingFaq]=useState('');const [faqDrawerOpen,setFaqDrawerOpen]=useState(false);const [faqSearch,setFaqSearch]=useState('');
 const [form,setForm]=useState<Form>(empty);const [editing,setEditing]=useState('');const [drawerOpen,setDrawerOpen]=useState(false);
 const [msg,setMsg]=useState('');const [formMsg,setFormMsg]=useState('');
 const [search,setSearch]=useState('');const [catFilter,setCatFilter]=useState('');const [statusFilter,setStatusFilter]=useState('');
 const [productPage,setProductPage]=useState(1);const [orderPage,setOrderPage]=useState(1);const [reviewPage,setReviewPage]=useState(1);const [supportPage,setSupportPage]=useState(1);const [faqPage,setFaqPage]=useState(1);
 const closeRef=useRef<HTMLButtonElement>(null);
 const headers=(tok=token)=>({Authorization:`Bearer ${tok}`,'Content-Type':'application/json'});

 async function load(tok=token){
  setChecking(true);
  try{
   const r=await fetch('/api/products?admin=1',{headers:headers(tok)});
   const d=await r.json().catch(()=>({}));
   if(!r.ok){setActive(false);setMsg(d.message||'Chave inválida. Confira e tente de novo.');return}
   setProducts(Array.isArray(d)?d:[]);setActive(true);sessionStorage.setItem(TOKEN_KEY,tok);
   const [o,rv,s,sh,fq,pc]=await Promise.all([
    fetch('/api/admin/orders',{headers:headers(tok)}),
    fetch('/api/admin/reviews',{headers:headers(tok)}),
    HAS_SUPPORT?fetch('/api/admin/support',{headers:headers(tok)}):Promise.resolve(null),
    fetch('/api/admin/shipping',{headers:headers(tok)}),
    fetch('/api/admin/faq',{headers:headers(tok)}),
    fetch('/api/admin/store-config',{headers:headers(tok)}),
   ]);
   if(o.ok)setOrders(await o.json());
   if(rv.ok)setReviews(await rv.json());
   if(s&&s.ok)setSupport(await s.json());
   if(sh.ok)setShipForm(shipFormFrom(await sh.json()));
   if(fq.ok)setFaqs(await fq.json());
   if(pc.ok){const cfg=await pc.json();setPixPercent(String(cfg.pixDiscountPercent??0));if(cfg.socialLinks)setSocial(cfg.socialLinks)}
  }catch{setActive(false);setMsg('Não consegui validar a chave agora. Tente de novo.')}
  finally{setChecking(false)}
 }
 useEffect(()=>{if(token)load(token)},[]); // eslint-disable-line
 useEffect(()=>{
  if(!drawerOpen&&!faqDrawerOpen)return;
  closeRef.current?.focus();
  const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape'){closeDrawer();closeFaqDrawer()}};
  document.addEventListener('keydown',onKey);
  const prev=document.body.style.overflow;document.body.style.overflow='hidden';
  return()=>{document.removeEventListener('keydown',onKey);document.body.style.overflow=prev};
 },[drawerOpen,faqDrawerOpen]); // eslint-disable-line

 const set=(k:keyof Form,v:string)=>setForm(f=>({...f,[k]:v}));
 function openNew(){setEditing('');setForm(empty);setFormMsg('');setDrawerOpen(true)}
 function openEdit(p:Product){setEditing(p.id);setFormMsg('');setForm({name:p.name,slug:p.slug,description:p.description,categorySlug:p.category,categoryName:p.categoryName||p.category,price:String(p.price),oldPrice:p.oldPrice?String(p.oldPrice):'',stock:String(p.stock),weightGrams:String(p.weightGrams??500),widthCm:p.widthCm?String(p.widthCm):'',heightCm:p.heightCm?String(p.heightCm):'',depthCm:p.depthCm?String(p.depthCm):'',imageUrl:p.imageUrl||'',icon:p.icon,badge:p.badge||'',delivery:p.delivery,status:p.status||'ACTIVE',featured:!!p.featured});setDrawerOpen(true)}
 function closeDrawer(){setDrawerOpen(false);setEditing('');setForm(empty);setFormMsg('')}
 function logout(){sessionStorage.removeItem(TOKEN_KEY);setToken('');setActive(false);setProducts([]);setOrders([]);setReviews([]);setSupport([]);setFaqs([]);setShipForm(null);setPixPercent(null);setPixMsg('');setSocial(null);setSocialMsg('');closeDrawer();closeFaqDrawer();setMsg('Admin desativado nesta aba.')}
 const setZone=(id:ShippingZoneId,k:keyof ZoneForm,v:string|boolean)=>setShipForm(f=>f?{...f,zones:{...f.zones,[id]:{...f.zones[id],[k]:v}}}:f);
 async function saveShipping(e:React.FormEvent){e.preventDefault();if(!shipForm||shipSaving)return;setShipSaving(true);setShipMsg('');
  const body:ShippingConfigData={
   pickupEnabled:shipForm.pickupEnabled,
   freeShippingAboveCents:shipForm.freeAbove.trim()?reaisToCents(shipForm.freeAbove):0,
   expressPercent:Number(shipForm.expressPercent)||0,
   zones:Object.fromEntries(SHIPPING_ZONE_IDS.map(id=>{const z=shipForm.zones[id];return[id,{
    label:z.label,baseCents:reaisToCents(z.base),extraKgCents:reaisToCents(z.extra),
    standardDays:[Number(z.stdMin)||0,Number(z.stdMax)||0] as [number,number],
    expressDays:[Number(z.expMin)||0,Number(z.expMax)||0] as [number,number],
    active:z.active}]})) as ShippingConfigData['zones'],
  };
  try{
   const r=await fetch('/api/admin/shipping',{method:'PUT',headers:headers(),body:JSON.stringify(body)});
   const d=await r.json().catch(()=>({}));
   if(r.ok){setShipForm(shipFormFrom(d));setShipMsg('✅ Tabela de entrega salva. Já vale para as próximas cotações e pedidos.')}
   else setShipMsg(d.message||'Erro ao salvar. Confira os valores e prazos.');
  }catch{setShipMsg('Erro de conexão ao salvar a tabela de entrega.')}
  finally{setShipSaving(false)}}
 async function savePixDiscount(e:React.FormEvent){e.preventDefault();if(pixPercent===null||pixSaving)return;
  const value=Number(pixPercent);
  if(!Number.isInteger(value)||value<0||value>50){setPixMsg('Informe um número inteiro de 0 a 50. 0 desliga o desconto.');return}
  setPixSaving(true);setPixMsg('');
  try{
   const r=await fetch('/api/admin/store-config',{method:'PUT',headers:headers(),body:JSON.stringify({pixDiscountPercent:value})});
   const d=await r.json().catch(()=>({}));
   if(r.ok){setPixPercent(String(d.pixDiscountPercent??value));setPixMsg(value>0?`✅ Desconto Pix de ${value}% salvo. Já vale na hora para a loja inteira.`:'✅ Desconto Pix desligado (0%). Já vale na hora.')}
   else setPixMsg(d.message||'Erro ao salvar o desconto Pix.');
  }catch{setPixMsg('Erro de conexão ao salvar o desconto Pix.')}
  finally{setPixSaving(false)}}
 async function saveSocialLinks(e:React.FormEvent){e.preventDefault();if(!social||socialSaving)return;
  const body=Object.fromEntries(SOCIAL_NETWORKS.map(n=>[n.key,(social[n.key]||'').trim()])) as SocialLinks;
  for(const n of SOCIAL_NETWORKS){const v=body[n.key];if(v&&!/^https?:\/\/[^\s]+\.[^\s]+$/.test(v)){setSocialMsg(`Confira o link do ${n.label}: use a URL completa, começando com https:// — ou deixe vazio para esconder o ícone.`);return}}
  setSocialSaving(true);setSocialMsg('');
  try{
   const r=await fetch('/api/admin/store-config',{method:'PUT',headers:headers(),body:JSON.stringify({socialLinks:body})});
   const d=await r.json().catch(()=>({}));
   if(r.ok){if(d.socialLinks)setSocial(d.socialLinks);setSocialMsg('✅ Redes sociais salvas. Os ícones do rodapé já mostram só os links preenchidos.')}
   else setSocialMsg(d.message||'Erro ao salvar as redes sociais.');
  }catch{setSocialMsg('Erro de conexão ao salvar as redes sociais.')}
  finally{setSocialSaving(false)}}
 async function onImage(file?:File){if(!file)return;if(!file.type.startsWith('image/')){setFormMsg('Escolha um arquivo de imagem.');return}
  const bmp=await createImageBitmap(file);const scale=Math.min(1,900/bmp.width);const c=document.createElement('canvas');c.width=Math.round(bmp.width*scale);c.height=Math.round(bmp.height*scale);c.getContext('2d')!.drawImage(bmp,0,0,c.width,c.height);set('imageUrl',c.toDataURL('image/jpeg',0.82));setFormMsg('Imagem pronta. Salve o produto para gravar.')}
 async function submit(e:React.FormEvent){e.preventDefault();
  const body={...form,slug:form.slug||slugify(form.name),price:Number(form.price.replace(',','.')),oldPrice:form.oldPrice?Number(form.oldPrice.replace(',','.')):null,stock:Number(form.stock),weightGrams:Number(form.weightGrams)||500,widthCm:form.widthCm?Number(form.widthCm):null,heightCm:form.heightCm?Number(form.heightCm):null,depthCm:form.depthCm?Number(form.depthCm):null,imageUrl:form.imageUrl||null,badge:form.badge||null};
  const r=await fetch(editing?`/api/products/${editing}`:'/api/products',{method:editing?'PATCH':'POST',headers:headers(),body:JSON.stringify(body)});
  const d=await r.json().catch(()=>({}));
  if(r.ok){setMsg('✅ Produto salvo no banco.');closeDrawer();load()}
  else setFormMsg(d.message||'Erro ao salvar. Confira os campos e tente de novo.')}
 async function del(p:Product){if(!confirm(`Excluir o produto “${p.name}”?`))return;const r=await fetch(`/api/products/${p.id}`,{method:'DELETE',headers:headers()});setMsg(r.ok?'Produto excluído.':'Erro ao excluir');if(r.ok)load()}
 async function toggleReview(id:string,approved:boolean){const r=await fetch(`/api/admin/reviews/${id}`,{method:'PATCH',headers:headers(),body:JSON.stringify({approved})});if(r.ok){setReviews(rs=>rs.map(x=>x.id===id?{...x,approved}:x));setMsg(approved?'✅ Avaliação publicada.':'Avaliação despublicada.')}else setMsg('Erro ao moderar avaliação.')}
 async function delReview(id:string){if(!confirm('Excluir esta avaliação?'))return;const r=await fetch(`/api/admin/reviews/${id}`,{method:'DELETE',headers:headers()});if(r.ok){setReviews(rs=>rs.filter(x=>x.id!==id));setMsg('Avaliação excluída.')}else setMsg('Erro ao excluir avaliação.')}
 async function toggleFeatured(p:Product,featured:boolean){setProducts(ps=>ps.map(x=>x.id===p.id?{...x,featured}:x));const r=await fetch(`/api/admin/products/${p.id}`,{method:'PATCH',headers:headers(),body:JSON.stringify({featured})});if(r.ok)setMsg(featured?'⭐ Produto no carrossel.':'Produto fora do carrossel.');else{setProducts(ps=>ps.map(x=>x.id===p.id?{...x,featured:!featured}:x));setMsg('Erro ao atualizar destaque do carrossel.')}}
 async function replySupport(id:string){const message=(replyDraft[id]||'').trim();if(!message)return;const r=await fetch(`/api/admin/support/${id}`,{method:'POST',headers:headers(),body:JSON.stringify({message})});const d=await r.json().catch(()=>({}));if(r.ok){setSupport(ss=>ss.map(x=>x.id===id?{...x,status:'ANSWERED',replies:[...(x.replies||[]),d]}:x));setReplyDraft(dd=>({...dd,[id]:''}));setMsg('✅ Resposta enviada no chat.')}else setMsg(d.message||'Erro ao responder no chat.')}
 async function toggleSupport(id:string,status:string){const next=status==='OPEN'?'ANSWERED':'OPEN';const r=await fetch(`/api/admin/support/${id}`,{method:'PATCH',headers:headers(),body:JSON.stringify({status:next})});if(r.ok){setSupport(ss=>ss.map(x=>x.id===id?{...x,status:next}:x));setMsg(next==='ANSWERED'?'✅ Dúvida marcada como respondida.':'Dúvida reaberta.')}else setMsg('Erro ao atualizar a dúvida.')}

 function openNewFaq(){setEditingFaq('');setFaqForm({...emptyFaq,sortOrder:String((faqs.reduce((m,f)=>Math.max(m,f.sortOrder),0)||0)+10)});setFormMsg('');setFaqDrawerOpen(true)}
 function openEditFaq(f:Faq){setEditingFaq(f.id);setFaqForm({question:f.question,answer:f.answer,sortOrder:String(f.sortOrder),active:f.active});setFormMsg('');setFaqDrawerOpen(true)}
 function closeFaqDrawer(){setFaqDrawerOpen(false);setEditingFaq('');setFaqForm(emptyFaq);setFormMsg('')}
 async function submitFaq(e:React.FormEvent){e.preventDefault();
  const body={question:faqForm.question.trim(),answer:faqForm.answer.trim(),sortOrder:Number(faqForm.sortOrder)||0,active:faqForm.active};
  const r=await fetch(editingFaq?`/api/admin/faq/${editingFaq}`:'/api/admin/faq',{method:editingFaq?'PATCH':'POST',headers:headers(),body:JSON.stringify(body)});
  const d=await r.json().catch(()=>({}));
  if(r.ok){setMsg(editingFaq?'✅ Pergunta atualizada.':'✅ Pergunta cadastrada.');closeFaqDrawer();load()}
  else setFormMsg(d.message||'Erro ao salvar a pergunta. Confira os campos.')}
 async function toggleFaq(f:Faq){const r=await fetch(`/api/admin/faq/${f.id}`,{method:'PATCH',headers:headers(),body:JSON.stringify({active:!f.active})});if(r.ok){setFaqs(fs=>fs.map(x=>x.id===f.id?{...x,active:!f.active}:x));setMsg(!f.active?'✅ Pergunta ativada na loja.':'Pergunta desativada.')}else setMsg('Erro ao atualizar a pergunta.')}
 async function delFaq(f:Faq){if(!confirm(`Excluir a pergunta “${f.question}”? As conversas que vieram dela continuam salvas.`))return;const r=await fetch(`/api/admin/faq/${f.id}`,{method:'DELETE',headers:headers()});if(r.ok){setFaqs(fs=>fs.filter(x=>x.id!==f.id));setMsg('Pergunta excluída.')}else setMsg('Erro ao excluir a pergunta.')}

 const filtered=useMemo(()=>{const q=search.trim().toLowerCase();return products.filter(p=>
  (!q||p.name.toLowerCase().includes(q)||p.slug.toLowerCase().includes(q)||(p.categoryName||p.category).toLowerCase().includes(q))&&
  (!catFilter||p.category===catFilter)&&
  (!statusFilter||(p.status||'ACTIVE')===statusFilter))},[products,search,catFilter,statusFilter]);
 const productView=pageSlice(filtered,productPage);
 const orderView=pageSlice(orders,orderPage);
 const reviewView=pageSlice(reviews,reviewPage);
 const supportView=pageSlice(support,supportPage);
 const filteredFaqs=useMemo(()=>{const q=faqSearch.trim().toLowerCase();return faqs.filter(f=>!q||f.question.toLowerCase().includes(q)||f.answer.toLowerCase().includes(q))},[faqs,faqSearch]);
 const faqView=pageSlice(filteredFaqs,faqPage);
 const openSupport=support.filter(s=>s.status==='OPEN').length;

 return <section className="panel admin-panel">
  <div className="admin-head">
   <h1>Admin giga-tech</h1>
   {active&&<span className="admin-head-actions">
    <span className="admin-active" role="status"><span className="admin-active-dot" aria-hidden="true"/>Ativo</span>
    <button type="button" className="admin-logout" onClick={logout}>Sair</button>
    <button type="button" className="btn" onClick={openNew}>➕ Novo produto</button>
   </span>}
  </div>
  {msg&&<p className="notice" role="status">{msg}</p>}

  {!active&&<form className="admin-key" onSubmit={e=>{e.preventDefault();load(token.trim())}}>
   <label>Chave do admin<input type="password" autoComplete="current-password" value={token} onChange={e=>setToken(e.target.value)} placeholder="Cole a chave do admin"/><small>Fica salva só nesta aba (sessionStorage).</small></label>
   <button className="btn" disabled={checking||!token.trim()}>{checking?'Validando…':'Ativar admin'}</button>
  </form>}

  {active&&<>
   <nav className="admin-tabs" aria-label="Seções do admin">
    <button type="button" className={`chip${tab==='produtos'?' active':''}`} aria-pressed={tab==='produtos'} onClick={()=>setTab('produtos')}>Produtos cadastrados ({products.length})</button>
    <button type="button" className={`chip${tab==='pedidos'?' active':''}`} aria-pressed={tab==='pedidos'} onClick={()=>setTab('pedidos')}>Pedidos ({orders.length})</button>
    <button type="button" className={`chip${tab==='avaliacoes'?' active':''}`} aria-pressed={tab==='avaliacoes'} onClick={()=>setTab('avaliacoes')}>Avaliações ({reviews.length})</button>
    <button type="button" className={`chip${tab==='entrega'?' active':''}`} aria-pressed={tab==='entrega'} onClick={()=>setTab('entrega')}>🚚 Entrega</button>
    <button type="button" className={`chip${tab==='pagamento'?' active':''}`} aria-pressed={tab==='pagamento'} onClick={()=>setTab('pagamento')}>💳 Pagamento</button>
    <button type="button" className={`chip${tab==='redes'?' active':''}`} aria-pressed={tab==='redes'} onClick={()=>setTab('redes')}>🌐 Redes sociais</button>
    <button type="button" className={`chip${tab==='perguntas'?' active':''}`} aria-pressed={tab==='perguntas'} onClick={()=>setTab('perguntas')}>Perguntas frequentes ({faqs.length})</button>
    {HAS_SUPPORT&&<button type="button" className={`chip${tab==='duvidas'?' active':''}`} aria-pressed={tab==='duvidas'} onClick={()=>setTab('duvidas')}>Conversas ({openSupport} abertas)</button>}
   </nav>

   {tab==='produtos'&&<div>
    <div className="admin-filters">
     <label>Buscar produto<input type="search" placeholder="Qual o nome do produto?" value={search} onChange={e=>{setSearch(e.target.value);setProductPage(1)}}/></label>
     <label>Categoria<select value={catFilter} onChange={e=>{setCatFilter(e.target.value);setProductPage(1)}}><option value="">Todas</option>{cats.map(c=><option key={c[0]} value={c[0]}>{c[1]}</option>)}</select></label>
     <label>Status<select value={statusFilter} onChange={e=>{setStatusFilter(e.target.value);setProductPage(1)}}><option value="">Todos</option><option value="ACTIVE">Publicado</option><option value="DRAFT">Rascunho</option><option value="ARCHIVED">Arquivado</option></select></label>
     {(search||catFilter||statusFilter)&&<button type="button" className="chip" onClick={()=>{setSearch('');setCatFilter('');setStatusFilter('');setProductPage(1)}}>Limpar filtros</button>}
    </div>
    <div className="admin-table-wrap"><table className="admin-table">
     <thead><tr><th scope="col">Destaque</th><th scope="col"><span className="admin-sr">Foto</span></th><th scope="col">Produto</th><th scope="col">Categoria</th><th scope="col">Preço</th><th scope="col">Estoque</th><th scope="col">Status</th><th scope="col">Ações</th></tr></thead>
     <tbody>
      {productView.items.map(p=><tr key={p.id}>
       <td><input type="checkbox" checked={!!p.featured} aria-label={`Destaque carrossel: ${p.name}`} onChange={e=>toggleFeatured(p,e.target.checked)}/></td>
       <td>{p.imageUrl?<img className="admin-thumb" src={p.imageUrl} alt=""/>:<span className="admin-thumb admin-thumb-empty" aria-hidden="true">{p.icon}</span>}</td>
       <td><b>{p.name}</b></td>
       <td>{p.categoryName||p.category}</td>
       <td>{money(p.price)}</td>
       <td>{p.stock}</td>
       <td><span className={`status-badge ${statusClass(p.status)}`}>{statusLabel(p.status)}</span></td>
       <td><span className="admin-actions"><button type="button" className="chip" onClick={()=>openEdit(p)}>Editar</button><button type="button" className="chip" onClick={()=>del(p)}>Excluir</button></span></td>
      </tr>)}
      {productView.items.length===0&&<tr><td colSpan={8}>Nenhum produto encontrado.</td></tr>}
     </tbody>
    </table></div>
    <Pager page={productView.safe} total={filtered.length} onPage={setProductPage} label="produtos"/>
   </div>}

   {tab==='pedidos'&&<div>
    <div className="admin-table-wrap"><table className="admin-table">
     <thead><tr><th scope="col">Código</th><th scope="col">Cliente</th><th scope="col">Itens</th><th scope="col">Total</th><th scope="col">Status</th><th scope="col">Data</th><th scope="col">Detalhes</th></tr></thead>
     <tbody>
      {orderView.items.map((o,i)=><tr key={o.id||o.code||i}>
       <td><b>{o.code||o.id||'—'}</b></td>
       <td>{o.customerName||o.customer?.name||'—'}{(o.customerEmail||o.customer?.email)&&<><br/><small>{o.customerEmail||o.customer?.email}</small></>}{o.phone&&<><br/><small>WhatsApp: {o.phone}</small></>}{o.deliveryMethod&&<><br/><small>{o.deliveryMethod}{typeof o.shippingCents==='number'?` · frete ${o.shippingCents===0?'grátis':money(o.shippingCents/100)}`:''}</small></>}{o.shipZip&&<><br/><small>CEP {o.shipZip}{o.shipCity?` · ${o.shipCity}/${o.shipState||''}`:''}</small></>}{o.shippingWeightGrams?<><br/><small>Peso total: {o.shippingWeightGrams} g{o.shippingEta?` · prazo: ${o.shippingEta}`:''}</small></>:null}</td>
       <td>{(o.items||[]).map(it=>`${it.quantity||1}x ${it.productName||'item'}`).join(', ')||'—'}</td>
       <td>{typeof o.totalCents==='number'?money(o.totalCents/100):'—'}{typeof o.subtotalCents==='number'&&typeof o.shippingCents==='number'&&<><br/><small>produtos {money(o.subtotalCents/100)}{typeof o.discountCents==='number'&&o.discountCents>0?` − desconto Pix${o.pixDiscountPercent?` (${o.pixDiscountPercent}%)`:''} ${money(o.discountCents/100)}`:''} + frete {money(o.shippingCents/100)}</small></>}</td>
       <td><span className="status-badge">{o.status||'—'}</span></td>
       <td>{o.createdAt?new Date(o.createdAt).toLocaleString('pt-BR'):'—'}</td>
       <td><details className="order-details"><summary>Ver</summary><pre>{JSON.stringify(o,null,2)}</pre></details></td>
      </tr>)}
      {orderView.items.length===0&&<tr><td colSpan={7}>Nenhum pedido ainda.</td></tr>}
     </tbody>
    </table></div>
    <Pager page={orderView.safe} total={orders.length} onPage={setOrderPage} label="pedidos"/>
   </div>}

   {tab==='avaliacoes'&&<div>
    {reviewView.items.length===0&&<p>Nenhuma avaliação ainda.</p>}
    {reviewView.items.map(r=><div className="line" key={r.id}><span><b>{'★'.repeat(r.rating)}{'☆'.repeat(5-r.rating)}</b> {r.productName}<br/>{r.name}: {r.comment||'(sem comentário)'}<br/><small>{new Date(r.createdAt).toLocaleString('pt-BR')} · {r.approved?'✅ Publicada':'🚫 Despublicada'}</small></span><span className="row"><button type="button" className="chip" onClick={()=>toggleReview(r.id,!r.approved)}>{r.approved?'Despublicar':'Publicar'}</button><button type="button" className="chip" onClick={()=>delReview(r.id)}>Excluir</button></span></div>)}
    <Pager page={reviewView.safe} total={reviews.length} onPage={setReviewPage} label="avaliações"/>
   </div>}

   {tab==='entrega'&&<div>
    <h2>Tabela de entrega</h2>
    <p className="ship-hint">O frete é calculado pelo CEP do cliente e pelo peso total do pedido: valor base da zona até 1 kg + adicional por cada kg extra inteiro (1,1 kg cobra como 2 kg). O peso de cada produto fica no cadastro dele, em “Peso para o frete (gramas)”.</p>
    {shipMsg&&<p className="notice" role="status">{shipMsg}</p>}
    {!shipForm&&<p>Carregando a tabela de entrega…</p>}
    {shipForm&&<form onSubmit={saveShipping}>
     <label className="row admin-check"><input type="checkbox" checked={shipForm.pickupEnabled} onChange={e=>setShipForm(f=>f?{...f,pickupEnabled:e.target.checked}:f)}/> Retirada na loja grátis</label>
     <div className="ship-admin-grid">
      <label>Frete grátis (econômica) em pedidos a partir de (R$)<input inputMode="decimal" placeholder="Ex.: 300,00" value={shipForm.freeAbove} onChange={e=>setShipForm(f=>f?{...f,freeAbove:e.target.value}:f)}/><small>Deixe vazio para desligar. Só a entrega econômica zera; a expressa continua cobrada.</small></label>
      <label>Adicional da entrega expressa (%)<input type="number" min="0" max="500" step="1" value={shipForm.expressPercent} onChange={e=>setShipForm(f=>f?{...f,expressPercent:e.target.value}:f)}/><small>80 significa: expressa = econômica + 80%, arredondada ao real inteiro.</small></label>
     </div>
     {SHIPPING_ZONE_IDS.map(id=>{const z=shipForm.zones[id];return <fieldset key={id} className="ship-zone">
      <legend>{z.label}</legend>
      <label className="row admin-check"><input type="checkbox" checked={z.active} onChange={e=>setZone(id,'active',e.target.checked)}/> Entregar nesta zona</label>
      <div className="ship-admin-grid">
       <label>Valor até 1 kg (R$)<input required inputMode="decimal" value={z.base} onChange={e=>setZone(id,'base',e.target.value)}/></label>
       <label>Adicional por kg extra (R$)<input required inputMode="decimal" value={z.extra} onChange={e=>setZone(id,'extra',e.target.value)}/></label>
       <label>Econômica: prazo mínimo (dias úteis)<input required type="number" min="0" max="90" step="1" value={z.stdMin} onChange={e=>setZone(id,'stdMin',e.target.value)}/></label>
       <label>Econômica: prazo máximo (dias úteis)<input required type="number" min="0" max="90" step="1" value={z.stdMax} onChange={e=>setZone(id,'stdMax',e.target.value)}/></label>
       <label>Expressa: prazo mínimo (dias úteis)<input required type="number" min="0" max="90" step="1" value={z.expMin} onChange={e=>setZone(id,'expMin',e.target.value)}/></label>
       <label>Expressa: prazo máximo (dias úteis)<input required type="number" min="0" max="90" step="1" value={z.expMax} onChange={e=>setZone(id,'expMax',e.target.value)}/></label>
      </div>
     </fieldset>})}
     <button className="btn" disabled={shipSaving}>{shipSaving?'Salvando…':'Salvar tabela de entrega'}</button>
    </form>}
   </div>}

   {tab==='pagamento'&&<div>
    <h2>Desconto no Pix</h2>
    <p className="ship-hint">Aqui você escolhe quantos % de desconto o cliente ganha pagando no Pix. <b>0 desliga</b> o desconto. Exemplo: com <b>5</b>, um produto de R$ 100 sai por <b>R$ 95 no Pix</b> e continua <b>R$ 100 no cartão</b>. O desconto é só nos produtos — <b>o frete não entra</b> na conta. Salvou, <b>vale na hora</b> na loja inteira (cards, produto, carrinho e checkout); pedidos já feitos não mudam.</p>
    {pixMsg&&<p className="notice" role="status">{pixMsg}</p>}
    {pixPercent===null&&<p>Carregando o desconto Pix…</p>}
    {pixPercent!==null&&<form onSubmit={savePixDiscount}>
     <label>Desconto Pix (%)<input type="number" min="0" max="50" step="1" inputMode="numeric" value={pixPercent} onChange={e=>setPixPercent(e.target.value)}/><small>Número inteiro de 0 a 50. Ex.: 5 = 5% de desconto nos produtos pagando no Pix.</small></label>
     <button className="btn" disabled={pixSaving}>{pixSaving?'Salvando…':'Salvar desconto Pix'}</button>
    </form>}
   </div>}

   {tab==='redes'&&<div>
    <h2>Redes sociais do rodapé</h2>
    <p className="ship-hint">Cole o link completo de cada rede que a loja tem (começando com <b>https://</b>). O ícone aparece no rodapé, na coluna “Seguir a Giga Tech”, e abre em nova aba. <b>Campo vazio = ícone escondido</b> — por isso só o Instagram vem preenchido. Salvou, vale na hora.</p>
    {socialMsg&&<p className="notice" role="status">{socialMsg}</p>}
    {!social&&<p>Carregando as redes sociais…</p>}
    {social&&<form onSubmit={saveSocialLinks}>
     <div className="ship-admin-grid">
      {SOCIAL_NETWORKS.map(n=><label key={n.key}>{n.label}<input type="url" inputMode="url" placeholder={n.placeholder} value={social[n.key]||''} onChange={e=>setSocial(f=>f?{...f,[n.key as SocialKey]:e.target.value}:f)}/><small>Vazio esconde o ícone do {n.label}.</small></label>)}
     </div>
     <button className="btn" disabled={socialSaving}>{socialSaving?'Salvando…':'Salvar redes sociais'}</button>
    </form>}
   </div>}

   {tab==='perguntas'&&<div>
    <div className="admin-filters">
     <label>Buscar pergunta<input type="search" placeholder="Ex.: frete, retirada, pagamento" value={faqSearch} onChange={e=>{setFaqSearch(e.target.value);setFaqPage(1)}}/></label>
     <button type="button" className="btn" onClick={openNewFaq}>➕ Nova pergunta</button>
    </div>
    <div className="admin-table-wrap"><table className="admin-table">
     <thead><tr><th scope="col">Ordem</th><th scope="col">Pergunta</th><th scope="col">Resposta</th><th scope="col">Status</th><th scope="col">Ações</th></tr></thead>
     <tbody>
      {faqView.items.map(f=><tr key={f.id}>
       <td>{f.sortOrder}</td>
       <td><b>{f.question}</b></td>
       <td>{f.answer.length>140?f.answer.slice(0,140)+'…':f.answer}</td>
       <td><span className={`status-badge ${f.active?'is-active':'is-archived'}`}>{f.active?'Ativa na loja':'Desativada'}</span></td>
       <td><span className="admin-actions">
        <button type="button" className="chip" onClick={()=>openEditFaq(f)}>Editar</button>
        <button type="button" className="chip" onClick={()=>toggleFaq(f)}>{f.active?'Desativar':'Ativar'}</button>
        <button type="button" className="chip" onClick={()=>delFaq(f)}>Excluir</button>
       </span></td>
      </tr>)}
      {faqView.items.length===0&&<tr><td colSpan={5}>Nenhuma pergunta encontrada.</td></tr>}
     </tbody>
    </table></div>
    <Pager page={faqView.safe} total={filteredFaqs.length} onPage={setFaqPage} label="perguntas frequentes"/>
   </div>}

   {HAS_SUPPORT&&tab==='duvidas'&&<div>
    {supportView.items.length===0&&<p>Nenhuma conversa recebida ainda.</p>}
    {supportView.items.map(s=><div className="support-thread" key={s.id} style={{borderBottom:'1px solid #ffffff22',padding:'14px 0'}}><p><b>{s.name}</b> · {s.contact}{s.legacyVisitor?' · conversa antiga de visitante':' · conta do cliente'} · <small>{new Date(s.createdAt).toLocaleString('pt-BR')} · {s.status==='OPEN'?'🟡 Aberta':'✅ Respondida'}</small></p>{s.faqQuestion&&<p className="support-origin">Veio da pergunta frequente: <b>{s.faqQuestion}</b></p>}<div className="support-messages">{[{id:'first',author:'VISITOR',body:s.message,createdAt:s.createdAt},...(s.replies||[])].map(b=><div key={b.id} className={`support-bubble ${b.author==='ADMIN'?'admin':'visitor'}`}><small>{b.author==='ADMIN'?'giga-tech':s.name} · {new Date(b.createdAt).toLocaleString('pt-BR')}</small><p>{b.body}</p></div>)}</div><form className="support-send" onSubmit={e=>{e.preventDefault();replySupport(s.id)}}><input maxLength={2000} placeholder="Responder na conversa..." value={replyDraft[s.id]||''} onChange={e=>setReplyDraft(dd=>({...dd,[s.id]:e.target.value}))} aria-label={`Responder ${s.name}`}/><button className="btn">Responder</button><button type="button" className="chip" onClick={()=>toggleSupport(s.id,s.status)}>{s.status==='OPEN'?'Marcar respondida':'Reabrir'}</button></form></div>)}
    <Pager page={supportView.safe} total={support.length} onPage={setSupportPage} label="conversas"/>
   </div>}
  </>}

  {drawerOpen&&<>
   <div className="admin-drawer-backdrop" onClick={closeDrawer}/>
   <aside className="admin-drawer" role="dialog" aria-modal="true" aria-label={editing?'Editar produto':'Novo produto'}>
    <div className="admin-drawer-head">
     <h2>{editing?'✏️ Editar produto':'➕ Novo produto'}</h2>
     <button type="button" ref={closeRef} className="admin-drawer-close" aria-label="Fechar formulário do produto" onClick={closeDrawer}>✕</button>
    </div>
    {formMsg&&<p className="notice" role="status">{formMsg}</p>}
    <form onSubmit={submit}>
     <label>Nome do produto *<input required placeholder="Ex.: Relógio social" value={form.name} onChange={e=>{set('name',e.target.value);if(!editing)set('slug',slugify(e.target.value))}}/></label>
     <label>Endereço do produto (slug) *<input required pattern="[a-z0-9-]+" placeholder="relogio-social" value={form.slug} onChange={e=>set('slug',slugify(e.target.value))}/><small>Preenche sozinho pelo nome. Só letras minúsculas, números e hífen.</small></label>
     <label>Descrição *<textarea required rows={4} placeholder="O que o cliente recebe, prazo e como é entregue..." value={form.description} onChange={e=>set('description',e.target.value)}/></label>
     <label>Categoria *<select value={form.categorySlug} onChange={e=>{const c=cats.find(x=>x[0]===e.target.value);set('categorySlug',e.target.value);if(c)set('categoryName',c[1])}}>{cats.map(c=><option key={c[0]} value={c[0]}>{c[1]}</option>)}</select></label>
     <label>Preço de venda (R$) *<input required inputMode="decimal" placeholder="49,90" value={form.price} onChange={e=>set('price',e.target.value)}/></label>
     <label>Preço antigo riscado (opcional)<input inputMode="decimal" placeholder="69,90" value={form.oldPrice} onChange={e=>set('oldPrice',e.target.value)}/></label>
     <label>Quantidade em estoque *<input required type="number" min="0" step="1" value={form.stock} onChange={e=>set('stock',e.target.value)}/></label>
     <label>Peso para o frete (gramas) *<input required type="number" min="1" step="1" placeholder="500" value={form.weightGrams} onChange={e=>set('weightGrams',e.target.value)}/><small>Pese o produto já embalado. 500 g = meio quilo; 1000 g = 1 kg. É esse peso que calcula o frete.</small></label>
     <label>Largura da caixa (cm, opcional)<input type="number" min="1" step="1" value={form.widthCm} onChange={e=>set('widthCm',e.target.value)}/></label>
     <label>Altura da caixa (cm, opcional)<input type="number" min="1" step="1" value={form.heightCm} onChange={e=>set('heightCm',e.target.value)}/></label>
     <label>Profundidade da caixa (cm, opcional)<input type="number" min="1" step="1" value={form.depthCm} onChange={e=>set('depthCm',e.target.value)}/><small>Medidas guardadas para uma futura cotação de transportadora; hoje o frete usa só o peso.</small></label>
     <label>Foto do produto<input type="file" accept="image/*" onChange={e=>onImage(e.target.files?.[0])}/><small>Escolha da galeria. A imagem é reduzida automaticamente.</small></label>
     {form.imageUrl&&<div><img src={form.imageUrl} alt="Prévia do produto" style={{maxWidth:'100%',borderRadius:12}}/><button type="button" className="chip" onClick={()=>set('imageUrl','')}>Remover foto</button></div>}
     <label>Ou link da imagem (opcional)<input type="url" placeholder="https://..." value={form.imageUrl.startsWith('data:')?'':form.imageUrl} onChange={e=>set('imageUrl',e.target.value)}/></label>
     <label>Ícone quando não tem foto<select value={form.icon} onChange={e=>set('icon',e.target.value)}>{['◆','⌚','📱','🎧','💄','🚗','🔊'].map(i=><option key={i}>{i}</option>)}</select></label>
     <label>Etiqueta de destaque (opcional)<input placeholder="Ex.: Mais vendido" value={form.badge} onChange={e=>set('badge',e.target.value)}/></label>
     <label>Como será entregue<select value={form.delivery} onChange={e=>set('delivery',e.target.value)}>{['Entrega combinada','Retirada combinada','Envio a combinar'].map(d=><option key={d}>{d}</option>)}</select></label>
     <label className="row admin-check"><input type="checkbox" checked={form.featured} onChange={e=>setForm(f=>({...f,featured:e.target.checked}))}/> Destaque carrossel</label>
     <label>Visibilidade<select value={form.status} onChange={e=>set('status',e.target.value)}><option value="DRAFT">Rascunho — não aparece na loja</option><option value="ACTIVE">Publicado — aparece na loja</option><option value="ARCHIVED">Arquivado — escondido</option></select></label>
     <div className="admin-drawer-actions">
      <button className="btn">{editing?'Salvar alterações':'Adicionar produto'}</button>
      <button type="button" className="chip" onClick={closeDrawer}>Cancelar</button>
     </div>
    </form>
   </aside>
  </>}
 
  {faqDrawerOpen&&<>
   <div className="admin-drawer-backdrop" onClick={closeFaqDrawer}/>
   <aside className="admin-drawer" role="dialog" aria-modal="true" aria-label={editingFaq?'Editar pergunta frequente':'Nova pergunta frequente'}>
    <div className="admin-drawer-head">
     <h2>{editingFaq?'✏️ Editar pergunta':'➕ Nova pergunta'}</h2>
     <button type="button" ref={closeRef} className="admin-drawer-close" aria-label="Fechar formulário da pergunta" onClick={closeFaqDrawer}>✕</button>
    </div>
    {formMsg&&<p className="notice" role="status">{formMsg}</p>}
    <form onSubmit={submitFaq}>
     <label>Pergunta *<input required maxLength={240} placeholder="Ex.: Vocês entregam no interior de Roraima?" value={faqForm.question} onChange={e=>setFaqForm(f=>({...f,question:e.target.value}))}/></label>
     <label>Resposta *<textarea required rows={7} maxLength={4000} placeholder="Resposta pronta que o cliente lê em Perguntas frequentes..." value={faqForm.answer} onChange={e=>setFaqForm(f=>({...f,answer:e.target.value}))}/></label>
     <label>Ordem na página<input type="number" step="1" value={faqForm.sortOrder} onChange={e=>setFaqForm(f=>({...f,sortOrder:e.target.value}))}/><small>Menor aparece primeiro. Use 10, 20, 30… para encaixar novas perguntas depois.</small></label>
     <label className="row admin-check"><input type="checkbox" checked={faqForm.active} onChange={e=>setFaqForm(f=>({...f,active:e.target.checked}))}/> Ativa na loja</label>
     <div className="admin-drawer-actions">
      <button className="btn">{editingFaq?'Salvar alterações':'Cadastrar pergunta'}</button>
      <button type="button" className="chip" onClick={closeFaqDrawer}>Cancelar</button>
     </div>
    </form>
   </aside>
  </>}
 </section>;
}
