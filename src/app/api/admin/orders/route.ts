import {NextResponse} from 'next/server';import {prisma,hasDatabase} from '@/lib/db';import {isAdmin,unauthorized} from '@/lib/auth';
export async function GET(req:Request){if(!isAdmin(req))return unauthorized();if(!hasDatabase())return NextResponse.json([]);
 const orders=await prisma.order.findMany({orderBy:{createdAt:'desc'},take:100,
  select:{id:true,code:true,status:true,subtotalCents:true,shippingCents:true,shippingMethod:true,shippingZone:true,shippingEta:true,shippingWeightGrams:true,totalCents:true,customerName:true,customerEmail:true,
   shipRecipient:true,shipZip:true,shipStreet:true,shipNumber:true,shipComplement:true,shipDistrict:true,shipCity:true,shipState:true,
   characterName:true,serverName:true,notes:true,createdAt:true,updatedAt:true,
   customer:{select:{name:true,email:true}},
   items:{select:{id:true,productId:true,productName:true,unitPriceCents:true,quantity:true,unitWeightGrams:true,totalCents:true}},
   payments:{select:{id:true,provider:true,method:true,status:true,amountCents:true,externalId:true,preferenceId:true,createdAt:true}}}});
 return NextResponse.json(orders.map(({characterName,serverName,...o})=>({...o,phone:characterName,deliveryMethod:serverName})))}
