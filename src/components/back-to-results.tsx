'use client';
import Link from 'next/link';
import {useEffect,useSyncExternalStore} from 'react';
import {usePathname,useRouter} from 'next/navigation';

// Navegação de volta do detalhe do produto (pedido de Douglas, 2026-12-19):
// ao clicar em qualquer link /produto/... (card, carrossel, balão/página do
// carrinho, checkout), salva origem + rolagem em sessionStorage. O botão
// "Voltar" e o voltar do navegador restauram busca/filtro (vivem na URL)
// e a posição exata da lista. Link direto cai no catálogo da categoria.
const ORIGIN_KEY='loja:origem-produto';
const RESTORE_KEY='loja:restaurar-rolagem';

type Origin={url:string;scrollY:number;slug:string;at:number};

function readOrigin():Origin|null{
 try{const raw=sessionStorage.getItem(ORIGIN_KEY);if(!raw)return null;
  const o=JSON.parse(raw) as Origin;
  return o&&typeof o.url==='string'&&o.url.startsWith('/')&&!o.url.startsWith('//')?o:null;
 }catch{return null}
}

// Montado globalmente (Footer em ui.tsx): captura cliques para o detalhe
// e restaura a rolagem ao retornar para a página de origem.
export function CatalogOriginTracker(){
 const pathname=usePathname();
 useEffect(()=>{
  const timers:ReturnType<typeof setTimeout>[]=[];
  // Restaura a rolagem se voltamos do detalhe para esta URL.
  try{
   const raw=sessionStorage.getItem(RESTORE_KEY);
   if(raw){
    const r=JSON.parse(raw) as {url:string;scrollY:number};
    const here=location.pathname+location.search;
    if(r.url===here&&typeof r.scrollY==='number'){
     sessionStorage.removeItem(RESTORE_KEY);
     const restore=()=>window.scrollTo(0,r.scrollY);
     requestAnimationFrame(restore);
     timers.push(setTimeout(restore,120),setTimeout(restore,400));
    }
   }
  }catch{/* sessionStorage indisponível: segue sem restaurar */}
  const onClick=(e:MouseEvent)=>{
   if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   const a=(e.target as HTMLElement).closest?.('a[href]') as HTMLAnchorElement|null;
   if(!a)return;
   let dest:URL;try{dest=new URL(a.href)}catch{return}
   if(dest.origin!==location.origin)return;
   const m=dest.pathname.match(/^\/produto\/([^/]+)\/?$/);
   if(!m)return;
   try{
    sessionStorage.setItem(ORIGIN_KEY,JSON.stringify({
     url:location.pathname+location.search,
     scrollY:window.scrollY,
     slug:decodeURIComponent(m[1]),
     at:Date.now(),
    } satisfies Origin));
   }catch{/* sem sessionStorage, o histórico ainda ajuda */}
  };
  document.addEventListener('click',onClick,true);
  return()=>{document.removeEventListener('click',onClick,true);timers.forEach(clearTimeout)};
 },[pathname]);
 return null;
}

function originLabel(url:string){
 if(url.startsWith('/carrinho'))return '← Voltar ao carrinho';
 if(url.startsWith('/checkout'))return '← Voltar à finalização';
 const q=new URLSearchParams(url.split('?')[1]||'');
 if(q.get('q')||(q.get('cat')&&q.get('cat')!=='todos'))return '← Voltar aos resultados';
 return '← Voltar ao catálogo';
}

export function BackToResults({slug,category,categoryName,productName}:{
 slug:string;category:string;categoryName:string;productName:string;
}){
 const router=useRouter();
 // Só usa a origem salva se foi deste produto e não é a própria página;
 // link direto/aberto de fora usa o fallback do catálogo.
 const raw=useSyncExternalStore(()=>()=>{},()=>{
  try{return sessionStorage.getItem(ORIGIN_KEY)}catch{return null}
 },()=>null);
 let origin:Origin|null=null;
 try{const o=raw?JSON.parse(raw) as Origin:null;
  if(o&&o.slug===slug&&o.url.startsWith('/')&&!o.url.startsWith('//')&&!o.url.startsWith('/produto/'))origin=o;
 }catch{origin=null}
 useEffect(()=>{
  // Voltar do navegador: marca a rolagem para restaurar na origem.
  const onPop=()=>{
   const cur=readOrigin();
   if(cur&&cur.slug===slug){
    try{sessionStorage.setItem(RESTORE_KEY,JSON.stringify({url:cur.url,scrollY:cur.scrollY}))}catch{}
   }
  };
  window.addEventListener('popstate',onPop);
  return()=>window.removeEventListener('popstate',onPop);
 },[slug]);

 const goBack=()=>{
  if(!origin)return;
  try{sessionStorage.setItem(RESTORE_KEY,JSON.stringify({url:origin.url,scrollY:origin.scrollY}))}catch{}
  router.push(origin.url,{scroll:false});
 };
 const fallback=`/?cat=${encodeURIComponent(category)}#catalogo`;
 return <div className="back-nav">
  <style>{`
   .back-nav{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;margin:0 0 14px}
   .back-nav-btn{display:inline-flex;align-items:center;min-height:44px;padding:8px 16px;border-radius:999px;
    border:1px solid var(--shop-line,#8886);color:var(--shop-text,inherit);background:var(--shop-hover,transparent);
    font:inherit;font-weight:700;text-decoration:none;cursor:pointer}
   .back-nav-btn:hover{border-color:var(--shop-accent,#888)}
   .back-nav-btn:focus-visible,.back-nav-crumb a:focus-visible{outline:3px solid var(--shop-focus,var(--shop-accent,#888));outline-offset:2px}
   .back-nav-crumb{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:.92rem;opacity:.92}
   .back-nav-crumb a{color:inherit;text-decoration:underline;text-underline-offset:3px;padding:6px 2px}
   .back-nav-crumb [aria-current]{font-weight:700}
  `}</style>
  {origin
   ?<button type="button" className="back-nav-btn" onClick={goBack}
      aria-label={`${originLabel(origin.url).replace('← ','')} mantendo busca, filtro e posição`}>
      {originLabel(origin.url)}</button>
   :<Link className="back-nav-btn" href={fallback} aria-label="Voltar ao catálogo">
      ← Voltar ao catálogo</Link>}
  <nav className="back-nav-crumb" aria-label="Você está aqui">
   <Link href="/#catalogo">Início</Link><span aria-hidden="true">/</span>
   <Link href={fallback}>{categoryName}</Link><span aria-hidden="true">/</span>
   <span aria-current="page">{productName}</span>
  </nav>
 </div>;
}
