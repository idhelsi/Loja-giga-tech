import {NextResponse} from 'next/server';
import {prisma,hasDatabase} from '@/lib/db';
import {DEFAULT_FAQS} from '@/lib/faq-defaults';
import {faqDto,faqSelect} from '@/lib/services/support';

// Perguntas frequentes públicas: somente ativas, na ordem do admin.
// Sem banco (demo/build), mostra as perguntas iniciais semeadas.
export async function GET(){
 if(!hasDatabase())
  return NextResponse.json(DEFAULT_FAQS.filter(f=>f.active)
   .sort((a,b)=>a.sortOrder-b.sortOrder)
   .map(f=>({id:f.slug,question:f.question,answer:f.answer,sortOrder:f.sortOrder})));
 const rows=await prisma.faq.findMany({
  where:{active:true},
  orderBy:[{sortOrder:'asc'},{createdAt:'asc'}],
  select:faqSelect,
 });
 return NextResponse.json(rows.map(r=>faqDto(r)));
}
