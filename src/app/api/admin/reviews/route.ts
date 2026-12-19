import {NextResponse} from 'next/server';import {dbMissing} from '@/lib/api';import {prisma,hasDatabase} from '@/lib/db';import {isAdmin,unauthorized} from '@/lib/auth';
export async function GET(req:Request){if(!isAdmin(req))return unauthorized();if(!hasDatabase())return dbMissing();
 const rows=await prisma.review.findMany({orderBy:{createdAt:'desc'},take:200,include:{product:{select:{name:true,slug:true}}}});
 return NextResponse.json(rows.map(r=>({id:r.id,name:r.name,rating:r.rating,comment:r.comment,approved:r.approved,createdAt:r.createdAt.toISOString(),productName:r.product.name,productSlug:r.product.slug})))}
