import {NextResponse} from 'next/server';import {fail} from '@/lib/api';import {prisma} from '@/lib/db';import {currentUser} from '@/lib/security';
export async function GET(){const u=await currentUser();if(!u)return fail('UNAUTHORIZED','Não autenticado',401);
 const orders=await prisma.order.findMany({where:{customerId:u.id},orderBy:{createdAt:'desc'},
  select:{id:true,code:true,status:true,subtotalCents:true,shippingCents:true,shippingMethod:true,shippingZone:true,shippingEta:true,shippingWeightGrams:true,shipZip:true,shipCity:true,shipState:true,totalCents:true,characterName:true,serverName:true,createdAt:true,
   items:{select:{id:true,productName:true,unitPriceCents:true,quantity:true,unitWeightGrams:true,totalCents:true}},
   payments:{select:{id:true,provider:true,method:true,status:true,amountCents:true,checkoutUrl:true,pixCopyPaste:true,createdAt:true}}}});
 return NextResponse.json(orders.map(({characterName,serverName,...o})=>({...o,phone:characterName,deliveryMethod:serverName})))}
