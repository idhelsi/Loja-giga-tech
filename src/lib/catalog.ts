import 'server-only'; import {prisma,hasDatabase} from './db'; import {expireStalePendingOrders} from './orders'; import {products as fallback,type Product} from '@/data/products';
type DbProduct={id:string;slug:string;name:string;description:string;priceCents:number;oldPriceCents:number|null;stock:number;imageUrl:string|null;icon:string;badge:string|null;delivery:string;status:string;featured:boolean;category:{slug:string;name:string}};
export const mapProduct=(p:DbProduct):Product=>({id:p.id,slug:p.slug,name:p.name,description:p.description,category:p.category.slug as Product['category'],categoryName:p.category.name,price:p.priceCents/100,oldPrice:p.oldPriceCents?p.oldPriceCents/100:undefined,stock:p.stock,imageUrl:p.imageUrl||undefined,icon:p.icon,badge:p.badge||undefined,delivery:p.delivery,status:p.status,featured:p.featured});
const publicFallback=()=>fallback.filter(p=>!p.status||p.status==='ACTIVE').map(p=>({...p,status:'ACTIVE'}));
export async function listProducts(includeInactive=false):Promise<Product[]>{
 if(!hasDatabase())return includeInactive?fallback:publicFallback();
 try{await expireStalePendingOrders().catch(()=>{});const rows=await prisma.product.findMany({where:includeInactive?{}:{status:'ACTIVE'},include:{category:true},orderBy:{createdAt:'asc'}});return rows.map(mapProduct)}
 catch{return []}}
export async function getProduct(slug:string){const all=await listProducts();return all.find(p=>p.slug===slug&&p.status==='ACTIVE')}
