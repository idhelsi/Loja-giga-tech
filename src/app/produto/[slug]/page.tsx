import {notFound} from 'next/navigation';
import {money,categoryLabels} from '@/lib/product-types';
import {getProduct,getProductReviews} from '@/lib/catalog';
import {ProductReviews} from '@/components/product-reviews';
import {RatingStars} from '@/components/rating-stars';
import {ShippingCalculator} from '@/components/shipping-calculator';
import AddButton from './add';
import {BackToResults} from '@/components/back-to-results';
export const dynamic='force-dynamic';
export default async function Page({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 const p=await getProduct(slug);
 if(!p)notFound();
 const reviews=await getProductReviews(slug);
 return <><BackToResults slug={p.slug} category={p.category} categoryName={p.categoryName||categoryLabels[p.category]} productName={p.name}/>
 <section className="panel">
  {p.imageUrl?<img className="product-img" src={p.imageUrl} alt={p.name}/>:<div className="icon">{p.icon}</div>}
  <small>{p.categoryName||categoryLabels[p.category]}</small>
  <h1>{p.name}</h1>
  <RatingStars average={p.ratingAverage} count={p.ratingCount}/>
  <p>{p.description}</p>
  <p>Estoque {p.stock}</p>
  <div className="price">{money(p.price)}</div>
  <AddButton product={p}/>
  <ShippingCalculator slug={p.slug} weightGrams={p.weightGrams??500} priceCents={Math.round(p.price*100)}/>
  <ProductReviews slug={p.slug} initial={reviews} average={p.ratingAverage} count={p.ratingCount}/>
 </section></>;
}
