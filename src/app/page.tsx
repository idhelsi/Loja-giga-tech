import {Suspense} from 'react';
import Link from 'next/link';
import {categoryLabels} from '@/lib/product-types';
import {listProducts} from '@/lib/catalog';
import {catalogQuerySchema} from '@/lib/validation';
import {ProductCard,CatalogSkeleton} from '@/components/product-card';
import {FeaturedCarousel} from '@/components/featured-carousel';
import {getPixDiscountPercent} from '@/lib/services/store-config';
export const dynamic='force-dynamic';
// Server-first: catálogo renderiza no servidor, filtros vivem na URL
// (?cat=relogios&q=...), client só nas ilhas (botão adicionar, header).
async function Catalog({cat,q,pixDiscountPercent}:{cat:string;q:string;pixDiscountPercent:number}){
 const products=await listProducts();
 const list=products.filter(p=>(cat==='todos'||p.category===cat)&&p.name.toLowerCase().includes(q.toLowerCase()));
 return list.length?<div className="grid">{list.map(p=><ProductCard key={p.id} p={p} pixDiscountPercent={pixDiscountPercent}/>)}</div>
  :<p>Nenhum produto encontrado para esse filtro.</p>;
}
export default async function Home({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const sp=await searchParams;
 const {cat,q}=catalogQuerySchema.parse({cat:sp.cat,q:sp.q});
 const href=(c:string)=>`/?cat=${c}${q?`&q=${encodeURIComponent(q)}`:''}#catalogo`;
 const all=await listProducts();const marked=all.filter(p=>p.featured);const featured=marked.length?marked:all.slice(0,5);
 const pixDiscountPercent=await getPixDiscountPercent();
 return <><FeaturedCarousel products={featured} pixDiscountPercent={pixDiscountPercent}/>
 <section className="section" id="catalogo"><h2>Catálogo</h2>
  {q&&<p className="catalog-search-note">Resultados para <strong>“{q}”</strong>
   <Link href={`/?cat=${cat}#catalogo`}>Limpar busca</Link></p>}
  <div className="filters">
   <Link className={`chip ${cat==='todos'?'active':''}`} href={href('todos')}>Todos</Link>
   {Object.entries(categoryLabels).map(([k,v])=>
    <Link key={k} className={`chip ${cat===k?'active':''}`} href={href(k)}>{v}</Link>)}
  </div>
  <Suspense fallback={<CatalogSkeleton/>}><Catalog cat={cat} q={q} pixDiscountPercent={pixDiscountPercent}/></Suspense>
 </section></>;
}
