import {SupportFaq} from '@/components/support-faq';

// Dúvidas: perguntas frequentes cadastradas no admin. O chat com a loja
// é discreto, exige login e fica salvo na conta do cliente; o WhatsApp
// da loja continua no rodapé.
export default function Page(){
 return <section className="panel faq-panel">
  <h1>Perguntas frequentes</h1>
  <p className="faq-intro">
   Entrega em Boa Vista e no interior, frete por CEP e peso, retirada,
   pagamento e troca — as respostas mais pedidas, sem precisar falar
   com ninguém.
  </p>
  <SupportFaq/>
 </section>;
}
