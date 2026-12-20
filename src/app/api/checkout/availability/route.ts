import {NextResponse} from 'next/server';
import {publicPaymentAvailability} from '@/lib/payments';
import {getPixDiscountPercent} from '@/lib/services/store-config';

// Disponibilidade pública para a tela decidir antes de pedir dados
// pessoais: booleanos de pagamento + % de desconto Pix vigente (valor
// público, aparece no card/checkout). Nenhum detalhe de configuração
// ou credencial sai daqui.
export async function GET() {
  return NextResponse.json(
    {...publicPaymentAvailability(), pixDiscountPercent: await getPixDiscountPercent()},
    {headers: {'Cache-Control': 'no-store'}},
  );
}
