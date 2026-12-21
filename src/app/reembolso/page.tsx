import Link from 'next/link';

// Troca e reembolso sem promessa automática: cada caso é analisado,
// como já diz a FAQ da loja. Pagamento online "Em breve", Pix manual.
export default function Page() {
  return (
    <section className="panel faq-panel legal-panel">
      <h1>Troca e reembolso</h1>
      <p className="faq-intro">
        Se algo der errado com o seu pedido, fale com a loja o quanto
        antes. Cada caso é analisado e você recebe retorno com a
        solução — sem promessa de troca automática sem análise.
      </p>
      <h2>Produto com defeito</h2>
      <p>
        Avise pelo WhatsApp ou pela conversa da sua conta, contando o
        que aconteceu e guardando o produto e a embalagem. Defeito de
        fabricação segue a garantia informada na venda; a loja orienta
        como devolver ou trocar o item.
      </p>
      <h2>Arrependimento</h2>
      <p>
        Compras feitas fora da loja física têm o prazo de
        arrependimento previsto na legislação de defesa do consumidor.
        Para valer, o produto precisa voltar sem sinais de uso e com
        os acessórios. Fale com a loja dentro do prazo para combinarmos
        a devolução.
      </p>
      <h2>Como o reembolso é feito</h2>
      <p>
        Depois da análise e, quando houver devolução, do recebimento
        do produto, o valor é devolvido via Pix para a chave que você
        indicar, ou abatido numa troca, como você preferir. O frete da
        devolução é combinado caso a caso: em defeito ou erro da loja,
        a loja assume; em arrependimento, combinamos antes do envio.
      </p>
      <h2>Como pedir</h2>
      <p>
        WhatsApp da loja:{' '}
        <a href="https://wa.me/5595981076408" target="_blank" rel="noopener noreferrer">
          (95) 98107-6408
        </a>{' '}
        ou a conversa da sua conta a partir de{' '}
        <Link href="/duvidas">Perguntas frequentes</Link>. Tenha em mãos
        o código do pedido, se tiver.
      </p>
    </section>
  );
}
