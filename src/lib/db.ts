import 'server-only'; import {PrismaClient} from '@prisma/client';
const g=globalThis as unknown as {prisma?:PrismaClient};
function client(){if(!g.prisma)g.prisma=new PrismaClient();return g.prisma}
// Lazy: build/demo sem DATABASE_URL não inicializa o client; postinstall gera o client em produção.
export const prisma=new Proxy({} as PrismaClient,{get(_t,prop){const c=client() as unknown as Record<string|symbol,unknown>;const v=c[prop];return typeof v==='function'?v.bind(c):v}});
export const hasDatabase=()=>Boolean(process.env.DATABASE_URL);
