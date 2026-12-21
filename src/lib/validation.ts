import {z} from 'zod';
// Schemas compartilhados front/back (mesma validação no formulário e na rota).
export const identifySchema=z.object({email:z.string().trim().email().max(254)});
export const loginSchema=z.object({email:z.string().trim().email().max(254),password:z.string().min(10).max(128)});
export const registerSchema=loginSchema.extend({name:z.string().trim().min(2).max(100)});
export const authSchema=loginSchema.extend({name:z.string().trim().min(2).max(100).optional()});
export const addressSchema=z.object({
 label:z.string().trim().min(1).max(40).default('Principal'),
 recipient:z.string().trim().min(2).max(100),
 zip:z.string().trim().regex(/^\d{5}-?\d{3}$/,'CEP inválido'),
 street:z.string().trim().min(2).max(160),
 number:z.string().trim().min(1).max(20),
 complement:z.string().trim().max(80).optional(),
 district:z.string().trim().min(2).max(80),
 city:z.string().trim().min(2).max(80),
 state:z.string().trim().length(2).transform(s=>s.toUpperCase()),
 isDefault:z.boolean().optional()});
export type AddressInput=z.infer<typeof addressSchema>;
export const productSchema=z.object({name:z.string().trim().min(2).max(160),slug:z.string().trim().regex(/^[a-z0-9-]+$/).max(160),description:z.string().trim().min(3).max(2000),categorySlug:z.string().trim().regex(/^[a-z0-9-]+$/),categoryName:z.string().trim().min(2).max(80).optional(),price:z.number().positive().max(100000),oldPrice:z.number().positive().max(100000).nullable().optional(),stock:z.number().int().min(0).max(100000),imageUrl:z.string().max(700000).refine(v=>/^https?:\/\//.test(v)||/^data:image\/(jpeg|png|webp);base64,/.test(v),'Imagem inválida').nullable().optional(),icon:z.string().max(8).optional(),badge:z.string().max(40).nullable().optional(),delivery:z.string().max(80).optional(),weightGrams:z.number().int().min(1).max(100000).default(500),widthCm:z.number().int().min(1).max(300).nullable().optional(),heightCm:z.number().int().min(1).max(300).nullable().optional(),depthCm:z.number().int().min(1).max(300).nullable().optional(),status:z.enum(['ACTIVE','DRAFT','ARCHIVED']).default('ACTIVE'),featured:z.boolean().default(false)});
export const featuredPatchSchema=z.object({featured:z.boolean()});
// Frete: o cliente escolhe só a OPÇÃO (pickup|standard|express). O valor
// nunca vem do navegador — o servidor recalcula pela tabela própria
// (src/lib/shipping.ts) com o peso real dos produtos. Retirada não exige
// CEP/endereço; entrega exige endereço completo.
export const shippingOptionSchema=z.enum(['pickup','standard','express']);
// Desconto Pix (aba "Pagamento" do admin): % inteiro de 0 a 50
// (= PIX_DISCOUNT_MAX em pix-discount.ts; sem import p/ os testes Node); 0 desliga.
export const storeConfigSchema=z.object({pixDiscountPercent:z.number().int().min(0).max(50)});
export type StoreConfigInput=z.infer<typeof storeConfigSchema>;
// Redes sociais (aba "Redes sociais" do admin): cada rede é uma URL
// http(s) válida ou vazio (vazio = ícone escondido no rodapé). A
// regra de URL é a mesma de src/lib/social-links.ts, repetida aqui
// sem import para os testes Node carregarem este arquivo direto.
const socialUrlSchema=z.string().trim().max(500).refine(v=>{
 if(!v)return true;
 try{const u=new URL(v);return (u.protocol==='https:'||u.protocol==='http:')&&u.hostname.includes('.')&&!u.username&&!u.password}catch{return false}
},'URL inválida: use um endereço completo, começando com https://');
export const socialLinksSchema=z.object({
 instagram:socialUrlSchema,facebook:socialUrlSchema,x:socialUrlSchema,
 youtube:socialUrlSchema,tiktok:socialUrlSchema,discord:socialUrlSchema,
 twitch:socialUrlSchema,linkedin:socialUrlSchema});
export type SocialLinksInput=z.infer<typeof socialLinksSchema>;
// paymentMethod: Pix tem o desconto configurado; cartão paga o preço cheio.
// Inter é só Pix — cartão com provider inter é recusado aqui e no servidor.
export const checkoutSchema=z.object({provider:z.enum(['mercado_pago','inter']),paymentMethod:z.enum(['pix','card']).default('pix'),name:z.string().trim().min(2).max(100),email:z.string().trim().email(),phone:z.string().trim().min(8).max(30).regex(/^[+\d][\d\s()+-]*$/,'Telefone inválido'),shippingOption:shippingOptionSchema.default('standard'),notes:z.string().max(1000).optional(),
 address:addressSchema.optional(),saveAddress:z.boolean().optional(),
 items:z.array(z.object({productId:z.string().min(1),slug:z.string().optional(),qty:z.number().int().min(1).max(99)})).min(1).max(50)})
 .superRefine((d,ctx)=>{
  if(d.shippingOption!=='pickup'&&!d.address)ctx.addIssue({code:'custom',path:['address'],message:'Preencha o endereço de entrega (com CEP) ou escolha retirada na loja'});
  if(d.provider==='inter'&&d.paymentMethod!=='pix')ctx.addIssue({code:'custom',path:['paymentMethod'],message:'Inter é só Pix: escolha Pix ou pague com cartão pelo Mercado Pago'});
 });
export type CheckoutInput=z.infer<typeof checkoutSchema>;
export const cartSchema=z.object({items:z.array(z.object({productId:z.string().min(1),slug:z.string().optional(),qty:z.number().int().min(0).max(99)})).max(50)});
export const catalogQuerySchema=z.object({cat:z.enum(['todos','relogios','smartwatches','audio','beleza','automotivo']).catch('todos'),q:z.string().trim().max(80).catch('')});
export const profileSchema=z.object({name:z.string().trim().min(2).max(100),phone:z.string().trim().max(30).nullable().optional(),avatarUrl:z.string().max(700000).refine(v=>/^https:\/\//.test(v)||/^data:image\/(jpeg|png|webp);base64,/.test(v),'Imagem inválida').nullable().optional()});

// Avaliação 5 estrelas: nome opcional (logado usa o nome da conta),
// comentário opcional, honeypot anti-spam `website`.
export const reviewSchema=z.object({slug:z.string().trim().regex(/^[a-z0-9-]+$/).max(160),name:z.string().trim().max(100).optional(),rating:z.number().int().min(1).max(5),comment:z.string().trim().max(1000).optional(),website:z.string().max(0).optional()});
export type ReviewInput=z.infer<typeof reviewSchema>;
export const reviewPatchSchema=z.object({approved:z.boolean()});

// Configuração do frete (aba "Entrega" do admin): valores em centavos,
// prazos em dias úteis [mín, máx] coerentes, nada negativo.
const daysSchema=z.tuple([z.number().int().min(0).max(90),z.number().int().min(0).max(90)])
 .refine(([min,max])=>min<=max,{message:'Prazo mínimo não pode ser maior que o máximo'});
export const shippingZoneSchema=z.object({
 label:z.string().trim().min(2).max(60),
 baseCents:z.number().int().min(0).max(1000000),
 extraKgCents:z.number().int().min(0).max(1000000),
 standardDays:daysSchema,
 expressDays:daysSchema,
 active:z.boolean()});
export const shippingConfigSchema=z.object({
 pickupEnabled:z.boolean(),
 freeShippingAboveCents:z.number().int().min(0).max(10000000),
 expressPercent:z.number().int().min(0).max(500),
 zones:z.object({
  boa_vista:shippingZoneSchema,
  interior_rr:shippingZoneSchema,
  norte:shippingZoneSchema,
  brasil:shippingZoneSchema})});
export type ShippingConfigInput=z.infer<typeof shippingConfigSchema>;

// Cotação de frete: CEP + itens (peso/subtotal reais vêm do banco) ou
// peso direto (página do produto/demo). Valor de frete nunca vem daqui.
export const shippingQuoteSchema=z.object({
 zip:z.string().trim().max(12).optional(),
 weightGrams:z.number().int().min(1).max(1000000).optional(),
 subtotalCents:z.number().int().min(0).max(100000000).optional(),
 items:z.array(z.object({productId:z.string().min(1).optional(),slug:z.string().optional(),qty:z.number().int().min(1).max(99)})).min(1).max(50).optional()})
 .superRefine((d,ctx)=>{if(!d.items&&!d.weightGrams)ctx.addIssue({code:'custom',path:['items'],message:'Informe os itens ou o peso para cotar o frete'})});
export type ShippingQuoteInput=z.infer<typeof shippingQuoteSchema>;

// Suporte: primeiro as perguntas frequentes cadastradas no admin; só
// depois, com login, o cliente abre conversa salva na conta. Não há
// cadastro de nome/contato. `website` é honeypot anti-spam.
export const faqSchema=z.object({question:z.string().trim().min(5).max(240),answer:z.string().trim().min(5).max(4000),sortOrder:z.number().int().min(-10000).max(10000).default(0),active:z.boolean().default(true)});
export type FaqInput=z.infer<typeof faqSchema>;
export const faqPatchSchema=z.object({question:z.string().trim().min(5).max(240).optional(),answer:z.string().trim().min(5).max(4000).optional(),sortOrder:z.number().int().min(-10000).max(10000).optional(),active:z.boolean().optional()}).refine(v=>Object.keys(v).length>0,'Informe ao menos um campo');
export const supportSchema=z.object({message:z.string().trim().min(2).max(2000),faqId:z.string().trim().min(1).max(80).optional(),website:z.string().max(0).optional()});
export type SupportInput=z.infer<typeof supportSchema>;
// Mensagem seguinte na conversa (cliente logado ou admin).
export const supportReplySchema=z.object({message:z.string().trim().min(1).max(2000),website:z.string().max(0).optional()});
export const supportStatusPatchSchema=z.object({status:z.enum(['OPEN','ANSWERED'])});
