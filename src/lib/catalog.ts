import 'server-only'; import {prisma,hasDatabase} from './db'; import {expireStalePendingOrders} from './orders'; import type {Product} from '@/lib/product-types';
type DbProduct={id:string;slug:string;name:string;description:string;priceCents:number;oldPriceCents:number|null;stock:number;imageUrl:string|null;icon:string;badge:string|null;delivery:string;status:string;featured:boolean;weightGrams:number;widthCm:number|null;heightCm:number|null;depthCm:number|null;reviews?:{rating:number}[];category:{slug:string;name:string}};
export const mapProduct=(p:DbProduct):Product=>({id:p.id,slug:p.slug,name:p.name,description:p.description,category:p.category.slug as Product['category'],categoryName:p.category.name,price:p.priceCents/100,oldPrice:p.oldPriceCents?p.oldPriceCents/100:undefined,stock:p.stock,imageUrl:p.imageUrl||undefined,icon:p.icon,badge:p.badge||undefined,delivery:p.delivery,status:p.status,featured:p.featured,weightGrams:p.weightGrams??500,widthCm:p.widthCm??undefined,heightCm:p.heightCm??undefined,depthCm:p.depthCm??undefined,ratingCount:p.reviews?.length||0,ratingAverage:p.reviews?.length?p.reviews.reduce((a,r)=>a+r.rating,0)/p.reviews.length:0});
export async function listProducts(includeInactive=false):Promise<Product[]>{
 if(!hasDatabase())return [];
 try{await expireStalePendingOrders().catch(()=>{});const rows=await prisma.product.findMany({where:includeInactive?{}:{status:'ACTIVE'},include:{category:true,reviews:{where:{approved:true},select:{rating:true}}},orderBy:{createdAt:'asc'}});return rows.map(mapProduct)}
 catch{return []}}
export async function getProduct(slug:string){const all=await listProducts();return all.find(p=>p.slug===slug&&p.status==='ACTIVE')}

export type ProductReview={id:string;name:string;rating:number;comment:string;createdAt:string};
export async function getProductReviews(slug:string):Promise<ProductReview[]>{
 if(!hasDatabase())return[];
 try{const rows=await prisma.review.findMany({where:{approved:true,product:{slug,status:'ACTIVE'}},orderBy:{createdAt:'desc'},take:100});return rows.map(r=>({id:r.id,name:r.name,rating:r.rating,comment:r.comment,createdAt:r.createdAt.toISOString()}))}catch{return[]}}
