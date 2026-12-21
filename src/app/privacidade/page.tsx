import Link from 'next/link';

// Privacidade em linguagem simples, só com o que a loja realmente
// guarda (conta, pedidos, endereços e conversas). Sem CNPJ ou
// endereço inventados.
export default function Page() {
  return (
    <section className="panel faq-panel legal-panel">
      <h1>Privacidade</h1>
      <p className="faq-intro">
        Aqui está, sem juridiquês, quais dados a Giga Tech guarda e
        para quê.
      </p>
      <h2>O que a loja guarda</h2>
      <p>
        Se você criar uma conta: nome, e-mail, telefone (se informar),
        foto de perfil (se enviar) e endereços de entrega que você
        salvar. Ao comprar: os itens do pedido, valores, forma de
        entrega e o endereço usado naquela compra. Ao falar com a loja
        pelo site: a conversa fica salva na sua conta para você reler a
        resposta depois.
      </p>
      <h2>Para quê</h2>
      <p>
        Só para atender você: confirmar e entregar o pedido, responder
        dúvidas, cuidar de troca ou reembolso e manter sua conta
        funcionando. A loja não vende seus dados.
      </p>
      <h2>No seu navegador</h2>
      <p>
        O site guarda no seu aparelho o carrinho e as preferências de
        idioma e região escolhidas no rodapé, para não perder tudo ao
        trocar de página. Limpar os dados do navegador apaga essas
        preferências.
      </p>
      <h2>Pagamento</h2>
      <p>
        O pagamento online está em breve e, hoje, o Pix é combinado
        pelos canais oficiais. A loja não pede dados de cartão por
        WhatsApp, Instagram ou e-mail.
      </p>
      <h2>Seus direitos e contato</h2>
      <p>
        Você pode pedir para ver, corrigir ou apagar os dados da sua
        conta falando com a loja no WhatsApp{' '}
        <a href="https://wa.me/5595981076408" target="_blank" rel="noopener noreferrer">
          (95) 98107-6408
        </a>{' '}
        ou pela conversa da sua conta em{' '}
        <Link href="/duvidas">Perguntas frequentes</Link>. Pedidos já
        feitos podem precisar ficar registrados pelo prazo que a lei
        exige.
      </p>
    </section>
  );
}
