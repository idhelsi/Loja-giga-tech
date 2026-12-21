import {PrismaClient} from '@prisma/client';
import {DEFAULT_SHIPPING_CONFIG} from '../src/lib/shipping';
import {DEFAULT_FAQS} from '../src/lib/faq-defaults';
import {DEFAULT_SOCIAL_LINKS} from '../src/lib/social-links';
const prisma=new PrismaClient();
const categories=[['relogios','Relógios'],['smartwatches','Smartwatches'],['audio','Áudio'],['beleza','Beleza'],['automotivo','Automotivo']] as const;
async function main(){
 for(const [slug,name] of categories)await prisma.category.upsert({where:{slug},update:{name},create:{slug,name}});
 // Frete: cria a configuração padrão só se ainda não existir.
 // update:{} de propósito — seed nunca sobrescreve ajuste do admin.
 await prisma.shippingConfig.upsert({
  where:{id:'default'},
  update:{},
  create:{
   id:'default',
   pickupEnabled:DEFAULT_SHIPPING_CONFIG.pickupEnabled,
   freeShippingAboveCents:DEFAULT_SHIPPING_CONFIG.freeShippingAboveCents,
   expressPercent:DEFAULT_SHIPPING_CONFIG.expressPercent,
   zones:DEFAULT_SHIPPING_CONFIG.zones,
  },
 });
 // Desconto Pix desligado (0) e redes sociais no padrão (só o
 // Instagram): cria só se ainda não existir. update:{} de propósito
 // — seed nunca sobrescreve ajuste do admin.
 await prisma.storeConfig.upsert({
  where:{id:'default'},
  update:{},
  create:{id:'default',pixDiscountPercent:0,socialLinks:DEFAULT_SOCIAL_LINKS},
 });
 // Perguntas frequentes iniciais: update:{} nunca sobrescreve o admin.
 for(const faq of DEFAULT_FAQS)await prisma.faq.upsert({where:{slug:faq.slug},update:{},create:faq});
}
main().finally(()=>prisma.$disconnect());
