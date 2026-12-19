import {NextResponse} from 'next/server';import {fail,dbMissing,invalid,checkOrigin} from '@/lib/api';import {prisma,hasDatabase} from '@/lib/db';import {getProductReviews} from '@/lib/catalog';import {reviewSchema} from '@/lib/validation';import {rateLimit,clientKey,currentUser} from '@/lib/security';
export async function GET(req:Request){const slug=new URL(req.url).searchParams.get('slug')||'';if(!/^[a-z0-9-]+$/.test(slug))return invalid('Produto inválido');return NextResponse.json(await getProductReviews(slug))}
export async function POST(req:Request){
 if(!checkOrigin(req))return fail('ORIGIN','Origem inválida',403);
 if(!hasDatabase())return dbMissing();
 if(!rateLimit(clientKey(req,'review'),5,600000))return fail('RATE','Muitas avaliações. Aguarde alguns minutos.',429);
 const p=reviewSchema.safeParse(await req.json().catch(()=>null));
 if(!p.success)return invalid('Avaliação inválida',p.error.issues);
 const product=await prisma.product.findFirst({where:{slug:p.data.slug,status:'ACTIVE'},select:{id:true}});
 if(!product)return fail('NOT_FOUND','Produto não encontrado',404);
 const user=await currentUser().catch(()=>null);
 const review=await prisma.review.create({data:{productId:product.id,customerId:user?.id||null,name:p.data.name||user?.name||'Cliente',rating:p.data.rating,comment:p.data.comment||'',approved:true}});
 return NextResponse.json({ok:true,review:{id:review.id,name:review.name,rating:review.rating,comment:review.comment,createdAt:review.createdAt.toISOString()}},{status:201});
}
