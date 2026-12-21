import {NextResponse} from 'next/server';

// Healthcheck leve para Docker/Coolify: só confirma que o processo Next
// responde. Não consulta o banco nem expõe configuração — assim uma
// instabilidade do Neon não faz o orquestrador reiniciar o container
// em loop. Para checar pagamento/banco, use /api/checkout/availability.
export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(
    {status: 'ok'},
    {headers: {'Cache-Control': 'no-store'}},
  );
}
