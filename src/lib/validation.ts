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
export const productSchema=z.object({name:z.string().trim().min(2).max(160),slug:z.string().trim().regex(/^[a-z0-9-]+$/).max(160),description:z.string().trim().min(3).max(2000),categorySlug:z.string().trim().regex(/^[a-z0-9-]+$/),categoryName:z.string().trim().min(2).max(80).optional(),price:z.number().positive().max(100000),oldPrice:z.number().positive().max(100000).nullable().optional(),stock:z.number().int().min(0).max(100000),imageUrl:z.string().max(700000).refine(v=>/^https?:\/\//.test(v)||/^data:image\/(jpeg|png|webp);base64,/.test(v),'Imagem inválida').nullable().optional(),icon:z.string().max(8).optional(),badge:z.string().max(40).nullable().optional(),delivery:z.string().max(80).optional(),status:z.enum(['ACTIVE','DRAFT','ARCHIVED']).default('ACTIVE'),featured:z.boolean().default(false)});
export const featuredPatchSchema=z.object({featured:z.boolean()});
export const checkoutSchema=z.object({provider:z.enum(['mercado_pago','inter']),name:z.string().trim().min(2).max(100),email:z.string().trim().email(),phone:z.string().trim().min(8).max(30).regex(/^[+\d][\d\s()+-]*$/,'Telefone inválido'),deliveryMethod:z.enum(['Entrega combinada','Retirada combinada','Envio a combinar']),notes:z.string().max(1000).optional(),
 address:addressSchema.optional(),saveAddress:z.boolean().optional(),
 items:z.array(z.object({productId:z.string().min(1),slug:z.string().optional(),qty:z.number().int().min(1).max(99)})).min(1).max(50)});
export type CheckoutInput=z.infer<typeof checkoutSchema>;
export const cartSchema=z.object({items:z.array(z.object({productId:z.string().min(1),slug:z.string().optional(),qty:z.number().int().min(0).max(99)})).max(50)});
export const catalogQuerySchema=z.object({cat:z.enum(['todos','relogios','smartwatches','audio','beleza','automotivo']).catch('todos'),q:z.string().trim().max(80).catch('')});
export const profileSchema=z.object({name:z.string().trim().min(2).max(100),phone:z.string().trim().max(30).nullable().optional(),avatarUrl:z.string().max(700000).refine(v=>/^https:\/\//.test(v)||/^data:image\/(jpeg|png|webp);base64,/.test(v),'Imagem inválida').nullable().optional()});

// Avaliação 5 estrelas: nome opcional (logado usa o nome da conta),
// comentário opcional, honeypot anti-spam `website`.
export const reviewSchema=z.object({slug:z.string().trim().regex(/^[a-z0-9-]+$/).max(160),name:z.string().trim().max(100).optional(),rating:z.number().int().min(1).max(5),comment:z.string().trim().max(1000).optional(),website:z.string().max(0).optional()});
export type ReviewInput=z.infer<typeof reviewSchema>;
export const reviewPatchSchema=z.object({approved:z.boolean()});
