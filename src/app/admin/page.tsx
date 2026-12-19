'use client';
import {useEffect,useState} from 'react';
import {money,type Product} from '@/data/products';
type Form={name:string;slug:string;description:string;categorySlug:string;categoryName:string;price:string;oldPrice:string;stock:string;imageUrl:string;icon:string;badge:string;delivery:string;status:string;featured:boolean};
const cats=[['relogios','Relógios'],['smartwatches','Smartwatches'],['audio','Áudio'],['beleza','Beleza'],['automotivo','Automotivo']];
const empty:Form={name:'',slug:'',description:'',categorySlug:'relogios',categoryName:'Relógios',price:'',oldPrice:'',stock:'1',imageUrl:'',icon:'◆',badge:'',delivery:'Entrega combinada',status:'DRAFT',featured:false};
const slugify=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export default function Page(){
 const [token,setToken]=useState(()=>typeof window==='undefined'?'':sessionStorage.getItem('giga-admin-token')||'');
 const [products,setProducts]=useState<Product[]>([]);const [orders,setOrders]=useState<unknown[]>([]);
 const [form,setForm]=useState<Form>(empty);const [editing,setEditing]=useState('');const [msg,setMsg]=useState('');
 const headers=()=>({Authorization:`Bearer ${token}`,'Content-Type':'application/json'});
 async function load(){const r=await fetch('/api/products?admin=1',{headers:headers()});const d=await r.json();if(r.ok)setProducts(d);else setMsg(d.message||'Token inválido');const o=await fetch('/api/admin/orders',{headers:headers()});if(o.ok)setOrders(await o.json())}
 useEffect(()=>{if(token)load()},[]); // eslint-disable-line
 const set=(k:keyof Form,v:string)=>setForm(f=>({...f,[k]:v}));
 function edit(p:Product){setEditing(p.id);setForm({name:p.name,slug:p.slug,description:p.description,categorySlug:p.category,categoryName:p.categoryName||p.category,price:String(p.price),oldPrice:p.oldPrice?String(p.oldPrice):'',stock:String(p.stock),imageUrl:p.imageUrl||'',icon:p.icon,badge:p.badge||'',delivery:p.delivery,status:p.status||'ACTIVE',featured:!!p.featured});window.scrollTo({top:0,behavior:'smooth'})}
 async function onImage(file?:File){if(!file)return;if(!file.type.startsWith('image/')){setMsg('Escolha um arquivo de imagem.');return}
  const bmp=await createImageBitmap(file);const scale=Math.min(1,900/bmp.width);const c=document.createElement('canvas');c.width=Math.round(bmp.width*scale);c.height=Math.round(bmp.height*scale);c.getContext('2d')!.drawImage(bmp,0,0,c.width,c.height);set('imageUrl',c.toDataURL('image/jpeg',0.82));setMsg('Imagem pronta. Salve o produto para gravar.')}
 async function submit(e:React.FormEvent){e.preventDefault();sessionStorage.setItem('giga-admin-token',token);
  const body={...form,slug:form.slug||slugify(form.name),price:Number(form.price.replace(',','.')),oldPrice:form.oldPrice?Number(form.oldPrice.replace(',','.')):null,stock:Number(form.stock),imageUrl:form.imageUrl||null,badge:form.badge||null};
  const r=await fetch(editing?`/api/products/${editing}`:'/api/products',{method:editing?'PATCH':'POST',headers:headers(),body:JSON.stringify(body)});const d=await r.json();setMsg(r.ok?'✅ Produto salvo no banco.':(d.message||'Erro ao salvar'));if(r.ok){setForm(empty);setEditing('');load()}}
 async function del(id:string){if(!confirm('Excluir este produto?'))return;const r=await fetch(`/api/products/${id}`,{method:'DELETE',headers:headers()});setMsg(r.ok?'Produto excluído.':'Erro ao excluir');load()}
 async function toggleFeatured(p:Product,featured:boolean){setProducts(ps=>ps.map(x=>x.id===p.id?{...x,featured}:x));const r=await fetch(`/api/admin/products/${p.id}`,{method:'PATCH',headers:headers(),body:JSON.stringify({featured})});if(r.ok)setMsg(featured?'⭐ Produto no carrossel.':'Produto fora do carrossel.');else{setProducts(ps=>ps.map(x=>x.id===p.id?{...x,featured:!featured}:x));setMsg('Erro ao atualizar destaque do carrossel.')}}
 return <section className="panel" style={{maxWidth:1200}}><h1>Admin giga-tech</h1>
 <label>Senha do admin (ADMIN_TOKEN)<input type="password" autoComplete="current-password" value={token} onChange={e=>setToken(e.target.value)} placeholder="Cole o token da Vercel"/><small>Fica salvo só nesta aba (sessionStorage).</small></label>
 <button className="btn" onClick={()=>{sessionStorage.setItem('giga-admin-token',token);load()}}>Entrar / atualizar</button>{msg&&<p className="notice">{msg}</p>}
 <div className="admin-grid"><form onSubmit={submit}><h2>{editing?'✏️ Editar':'➕ Adicionar'} produto</h2>
 <label>Nome do produto *<input required placeholder="Ex.: Relógio social" value={form.name} onChange={e=>{set('name',e.target.value);if(!editing)set('slug',slugify(e.target.value))}}/></label>
 <label>Endereço do produto (slug) *<input required pattern="[a-z0-9-]+" placeholder="relogio-social" value={form.slug} onChange={e=>set('slug',slugify(e.target.value))}/><small>Preenche sozinho pelo nome. Só letras minúsculas, números e hífen.</small></label>
 <label>Descrição *<textarea required rows={4} placeholder="O que o cliente recebe, prazo e como é entregue..." value={form.description} onChange={e=>set('description',e.target.value)}/></label>
 <label>Categoria *<select value={form.categorySlug} onChange={e=>{const c=cats.find(x=>x[0]===e.target.value);set('categorySlug',e.target.value);if(c)set('categoryName',c[1])}}>{cats.map(c=><option key={c[0]} value={c[0]}>{c[1]}</option>)}</select></label>
 <label>Preço de venda (R$) *<input required inputMode="decimal" placeholder="49,90" value={form.price} onChange={e=>set('price',e.target.value)}/></label>
 <label>Preço antigo riscado (opcional)<input inputMode="decimal" placeholder="69,90" value={form.oldPrice} onChange={e=>set('oldPrice',e.target.value)}/></label>
 <label>Quantidade em estoque *<input required type="number" min="0" step="1" value={form.stock} onChange={e=>set('stock',e.target.value)}/></label>
 <label>Foto do produto<input type="file" accept="image/*" onChange={e=>onImage(e.target.files?.[0])}/><small>Escolha da galeria. A imagem é reduzida automaticamente.</small></label>
 {form.imageUrl&&<div><img src={form.imageUrl} alt="Prévia do produto" style={{maxWidth:'100%',borderRadius:12}}/><button type="button" className="chip" onClick={()=>set('imageUrl','')}>Remover foto</button></div>}
 <label>Ou link da imagem (opcional)<input type="url" placeholder="https://..." value={form.imageUrl.startsWith('data:')?'':form.imageUrl} onChange={e=>set('imageUrl',e.target.value)}/></label>
 <label>Ícone quando não tem foto<select value={form.icon} onChange={e=>set('icon',e.target.value)}>{['◆','🪙','🐉','⚔️','🗝️','🛡️','🏆'].map(i=><option key={i}>{i}</option>)}</select></label>
 <label>Etiqueta de destaque (opcional)<input placeholder="Ex.: Mais vendido" value={form.badge} onChange={e=>set('badge',e.target.value)}/></label>
 <label>Como será entregue<select value={form.delivery} onChange={e=>set('delivery',e.target.value)}><option>Entrega combinada no jogo</option><option>Entrega em até 1 hora</option><option>Entrega em até 24 horas</option><option>Rush agendado com o cliente</option></select></label>
 <label className="row"><input type="checkbox" checked={form.featured} onChange={e=>setForm(f=>({...f,featured:e.target.checked}))}/> Destaque carrossel</label>
 <label>Visibilidade<select value={form.status} onChange={e=>set('status',e.target.value)}><option value="DRAFT">Rascunho — não aparece na loja</option><option value="ACTIVE">Publicado — aparece na loja</option><option value="ARCHIVED">Arquivado — escondido</option></select></label>
 <button className="btn">{editing?'Salvar alterações':'Adicionar produto'}</button>
 {editing&&<button type="button" className="chip" onClick={()=>{setEditing('');setForm(empty)}}>Cancelar edição</button>}</form>
 <div><h2>Produtos ({products.length})</h2>{products.map(p=><div className="line" key={p.id}><span>{p.imageUrl&&<img src={p.imageUrl} alt="" style={{width:54,height:54,objectFit:'cover',borderRadius:8,verticalAlign:'middle',marginRight:8}}/>}<b>{p.name}</b><br/>{p.categoryName||p.category} · {money(p.price)} · estoque {p.stock} · {p.status==='ACTIVE'?'Publicado':p.status==='DRAFT'?'Rascunho':'Arquivado'}</span><span className="row"><label className="row"><input type="checkbox" checked={!!p.featured} onChange={e=>toggleFeatured(p,e.target.checked)}/> Destaque carrossel</label><button className="chip" onClick={()=>edit(p)}>Editar</button><button className="chip" onClick={()=>del(p.id)}>Excluir</button></span></div>)}
 <h2>Pedidos no banco ({orders.length})</h2><pre style={{whiteSpace:'pre-wrap'}}>{JSON.stringify(orders,null,2).slice(0,4000)}</pre></div></div></section>}
