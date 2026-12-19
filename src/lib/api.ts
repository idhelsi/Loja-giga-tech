import 'server-only';
import {NextResponse} from 'next/server';

// Envelope de erro único (padrão B7Store Backend): toda rota responde erro no
// mesmo formato. `message` fica no topo por compatibilidade com o front atual.
export function fail(code: string, message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    {ok: false, message, error: {code, message, ...(details ? {details} : {})}},
    {status},
  );
}
export const unauthorized = () =>
  fail('UNAUTHORIZED', 'Não autorizado. Configure ADMIN_TOKEN e informe o token no painel.', 401);
export const dbMissing = () => fail('DB_NOT_CONFIGURED', 'DATABASE_URL não configurada', 503);
export const invalid = (message = 'Dados inválidos', details?: unknown) =>
  fail('VALIDATION_ERROR', message, 400, details);

// CSRF defense-in-depth p/ rotas autenticadas por cookie (SameSite=Lax já ajuda):
// Origin/Referer, quando presentes, precisam ser do próprio host; em produção,
// mutação sem Origin nem Referer é recusada (fail-closed).
export function checkOrigin(req: Request) {
  if (['GET','HEAD','OPTIONS'].includes(req.method)) return null;
  if (req.headers.get('sec-fetch-site') === 'cross-site')
    return fail('FORBIDDEN_ORIGIN', 'Origem não permitida', 403);
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  const source = req.headers.get('origin') || req.headers.get('referer');
  if (!source)
    return process.env.NODE_ENV === 'production'
      ? fail('FORBIDDEN_ORIGIN', 'Origem não permitida', 403) : null;
  try {
    return new URL(source).host === host
      ? null : fail('FORBIDDEN_ORIGIN', 'Origem não permitida', 403);
  } catch { return fail('FORBIDDEN_ORIGIN', 'Origem não permitida', 403); }
}
