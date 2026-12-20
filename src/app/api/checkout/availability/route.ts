import {NextResponse} from 'next/server';
import {publicPaymentAvailability} from '@/lib/payments';

// Só booleanos de disponibilidade para a tela decidir antes de pedir dados
// pessoais. Nenhum detalhe de configuração ou credencial sai daqui.
export async function GET() {
  return NextResponse.json(publicPaymentAvailability(), {
    headers: {'Cache-Control': 'no-store'},
  });
}
