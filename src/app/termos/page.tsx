import Link from 'next/link';

// Termos de uso simples e honestos: pagamento online ainda é "Em
// breve" e o Pix é combinado pelos canais oficiais. Sem CNPJ ou
// endereço inventados.
export default function Page() {
  return (
    <section className="panel faq-panel legal-panel">
      <h1>Termos de uso</h1>
      <p className="faq-intro">
        Estes termos resumem como a Giga Tech vende por este site. Ao
        comprar ou criar uma conta, você concorda com o que está aqui.
      </p>
      <h2>Produtos e preços</h2>
      <p>
        Os produtos, preços e estoques são os mostrados no catálogo, em
        reais (BRL). Se um item ficar sem estoque ou um preço estiver
        errado, a loja confirma com você antes de fechar o pedido —
        nada é cobrado sem essa confirmação.
      </p>
      <h2>Pagamento</h2>
      <p>
        Hoje o pagamento é feito via <strong>Pix combinado</strong>{' '}
        pelos canais oficiais da loja, como o WhatsApp (95) 98107-6408.
        O pagamento online direto no site está{' '}
        <strong>em breve</strong>: enquanto um método aparecer como “Em
        breve” na finalização, ele ainda não está liberado. Não pague
        por links ou chaves enviados fora dos canais oficiais sem
        confirmar antes com a loja.
      </p>
      <h2>Entrega e retirada</h2>
      <p>
        O frete é calculado pelo CEP e pelo peso do pedido, nas zonas e
        prazos mostrados no carrinho. Quando a retirada estiver ativa,
        ela é combinada com a loja depois da confirmação do pedido.
        Entregas e preços valem para o Brasil.
      </p>
      <h2>Conta do cliente</h2>
      <p>
        A conta serve para acompanhar pedidos, endereços e conversas
        com a loja. Mantenha sua senha em sigilo; a loja nunca pede sua
        senha por WhatsApp, Instagram ou e-mail.
      </p>
      <h2>Troca e reembolso</h2>
      <p>
        Veja como funciona em <Link href="/reembolso">Troca e reembolso</Link>{' '}
        e as respostas prontas em{' '}
        <Link href="/duvidas">Perguntas frequentes</Link>.
      </p>
      <h2>Contato</h2>
      <p>
        WhatsApp da loja:{' '}
        <a href="https://wa.me/5595981076408" target="_blank" rel="noopener noreferrer">
          (95) 98107-6408
        </a>{' '}
        · Instagram:{' '}
        <a
          href="https://www.instagram.com/giga_techimport/"
          target="_blank"
          rel="noopener noreferrer"
        >
          @giga_techimport
        </a>
        .
      </p>
    </section>
  );
}
