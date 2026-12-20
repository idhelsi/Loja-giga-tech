import {Suspense} from 'react';
import Link from 'next/link';
import {categoryLabels} from '@/lib/product-types';
import {listProducts} from '@/lib/catalog';
import {catalogQuerySchema} from '@/lib/validation';
import {ProductCard,CatalogSkeleton} from '@/components/product-card';
import {FeaturedCarousel} from '@/components/featured-carousel';
export const dynamic='force-dynamic';
// Server-first: catálogo renderiza no servidor, filtros vivem na URL
// (?cat=relogios&q=...), client só nas ilhas (botão adicionar, header).
async function Catalog({cat,q}:{cat:string;q:string}){
 const products=await listProducts();
 const list=products.filter(p=>(cat==='todos'||p.category===cat)&&p.name.toLowerCase().includes(q.toLowerCase()));
 return list.length?<div className="grid">{list.map(p=><ProductCard key={p.id} p={p}/>)}</div>
  :<p>Nenhum produto encontrado para esse filtro.</p>;
}
export default async function Home({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const sp=await searchParams;
 const {cat,q}=catalogQuerySchema.parse({cat:sp.cat,q:sp.q});
 const href=(c:string)=>`/?cat=${c}${q?`&q=${encodeURIComponent(q)}`:''}#catalogo`;
 const all=await listProducts();const marked=all.filter(p=>p.featured);const featured=marked.length?marked:all.slice(0,5);
 return <><FeaturedCarousel products={featured}/>
 <section className="section" id="catalogo"><h2>Catálogo</h2>
  <form method="get" action="/#catalogo" className="row">
   <input name="q" placeholder="Buscar produto..." defaultValue={q} style={{maxWidth:360}}/>
   <input type="hidden" name="cat" value={cat}/>
   <button className="chip">Buscar</button>
  </form>
  <div className="filters">
   <Link className={`chip ${cat==='todos'?'active':''}`} href={href('todos')}>Todos</Link>
   {Object.entries(categoryLabels).map(([k,v])=>
    <Link key={k} className={`chip ${cat===k?'active':''}`} href={href(k)}>{v}</Link>)}
  </div>
  <Suspense fallback={<CatalogSkeleton/>}><Catalog cat={cat} q={q}/></Suspense>
 </section></>;
}
