import {NextResponse} from 'next/server';
import {prisma, hasDatabase} from '@/lib/db';
import {authSchema} from '@/lib/validation';
import {hashPassword, createSession, rateLimit, clientKey} from '@/lib/security';
import {mergeGuestCartOnLogin} from '@/lib/services/cart';
import {fail,invalid,dbMissing,checkOrigin} from '@/lib/api';

export async function POST(req: Request) {const o=checkOrigin(req);if(o)return o;
  if (!rateLimit(clientKey(req, 'register'), 5)) {
    return fail('RATE_LIMITED','Muitas tentativas',429);
  }
  if (!hasDatabase()) {
    return dbMissing();
  }
  const parsed = authSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !parsed.data.name) {
    return invalid('Dados inválidos; senha mínima 10 caracteres');
  }
  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.customer.findUnique({where: {email}});
  if (existing) {
    // Compra como visitante cria registro sem senha. Não deixamos criar senha
    // direto aqui: qualquer pessoa que soubesse o e-mail tomaria o histórico
    // de pedidos. Isso precisa de verificação por e-mail antes de divulgar.
    const message = existing.passwordHash
      ? 'E-mail já cadastrado. Faça login.'
      : 'Este e-mail já foi usado numa compra como visitante. Fale com a loja para ativar sua conta.';
    return fail('EMAIL_TAKEN',message,409);
  }
  try {
    const user = await prisma.customer.create({
      data: {name: parsed.data.name, email, passwordHash: await hashPassword(parsed.data.password)},
    });
    await createSession(user.id, user.role);
    await mergeGuestCartOnLogin(user.id);
    return NextResponse.json(
      {id: user.id, name: user.name, email: user.email, role: user.role},
      {status: 201},
    );
  } catch (e) {
    // Dois cadastros ao mesmo tempo com o mesmo e-mail: o segundo cai aqui.
    if ((e as {code?: string})?.code === 'P2002') {
      return fail('EMAIL_TAKEN','E-mail já cadastrado. Faça login.',409);
    }
    throw e;
  }
}
