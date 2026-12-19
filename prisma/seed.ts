import {PrismaClient} from '@prisma/client';
const prisma=new PrismaClient();
const categories=[['relogios','Relógios'],['smartwatches','Smartwatches'],['audio','Áudio'],['beleza','Beleza'],['automotivo','Automotivo']] as const;
async function main(){for(const [slug,name] of categories)await prisma.category.upsert({where:{slug},update:{name},create:{slug,name}})}
main().finally(()=>prisma.$disconnect());
