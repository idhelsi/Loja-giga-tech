import 'server-only';
import {prisma} from '../db';
import type {Prisma} from '@prisma/client';
import type {AddressInput} from '../validation';
// CRUD de endereços sempre filtrado pelo dono (anti-IDOR).
export const listAddresses=(customerId:string)=>prisma.address.findMany({where:{customerId},orderBy:[{isDefault:'desc'},{createdAt:'asc'}]});
export async function createAddress(customerId:string,data:AddressInput){
 return prisma.$transaction(async (tx:Prisma.TransactionClient)=>{
  const count=await tx.address.count({where:{customerId}});
  const isDefault=data.isDefault||count===0;
  if(isDefault)await tx.address.updateMany({where:{customerId},data:{isDefault:false}});
  return tx.address.create({data:{customerId,...data,complement:data.complement||null,isDefault}});
 });
}
export async function updateAddress(customerId:string,id:string,data:AddressInput){
 return prisma.$transaction(async (tx:Prisma.TransactionClient)=>{
  if(data.isDefault)await tx.address.updateMany({where:{customerId},data:{isDefault:false}});
  const r=await tx.address.updateMany({where:{id,customerId},data:{...data,complement:data.complement||null}});
  return r.count?tx.address.findUnique({where:{id}}):null;
 });
}
export async function deleteAddress(customerId:string,id:string){
 const r=await prisma.address.deleteMany({where:{id,customerId}});return r.count>0;
}
