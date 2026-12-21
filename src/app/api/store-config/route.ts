import {NextResponse} from 'next/server';
import {getSocialLinks} from '@/lib/services/store-config';

// Público, só leitura: URLs das redes sociais para os ícones do
// rodapé. Sem banco/linha salva, devolve o padrão (só o Instagram).
export async function GET() {
  return NextResponse.json({socialLinks: await getSocialLinks()});
}
