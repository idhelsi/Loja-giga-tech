// Perguntas frequentes iniciais da Giga Tech. São semeadas no banco pela
// migration/seed e podem ser editadas, desativadas ou excluídas no admin;
// o seed nunca sobrescreve uma pergunta que Douglas já ajustou.
export type FaqDefault = {
  slug: string;
  question: string;
  answer: string;
  sortOrder: number;
  active: boolean;
};

export const DEFAULT_FAQS: FaqDefault[] = [
  {
    slug: 'entrega-boa-vista',
    question: 'Vocês entregam em Boa Vista?',
    answer:
      'Sim. Em Boa Vista a entrega é combinada com a loja e o frete aparece no carrinho pelo seu CEP: a tabela atual parte de R$ 10,00 até 1 kg, com adicional por kg extra, e prazo estimado de 1 a 2 dias úteis na entrega econômica. Os valores e prazos vigentes são sempre os mostrados na finalização da compra.',
    sortOrder: 10,
    active: true,
  },
  {
    slug: 'frete-cep-peso',
    question: 'Como o frete é calculado?',
    answer:
      'Pelo CEP de destino e pelo peso total do pedido. Cada produto tem um peso cadastrado; somamos tudo, arredondamos para o kg inteiro seguinte (1,1 kg cobra como 2 kg) e aplicamos a tabela da sua zona: Boa Vista, interior de Roraima, Região Norte ou resto do Brasil. Você pode calcular antes de comprar no botão “Calcular frete e prazo” da página do produto, só com o CEP.',
    sortOrder: 20,
    active: true,
  },
  {
    slug: 'prazos-entrega',
    question: 'Quais são os prazos de entrega?',
    answer:
      'Os prazos estimados aparecem junto das opções de entrega no carrinho, em dias úteis: Boa Vista costuma ser o mais rápido, depois interior de Roraima, Região Norte e resto do Brasil. A entrega expressa, quando disponível, reduz o prazo com adicional sobre a econômica. O prazo começa depois da confirmação do pedido e do pagamento combinado.',
    sortOrder: 30,
    active: true,
  },
  {
    slug: 'retirada',
    question: 'Posso retirar meu pedido?',
    answer:
      'Pode, quando a opção de retirada estiver ativa no carrinho: ela é grátis e não pede endereço. Depois de finalizar, combinamos o local e o horário de retirada pelo WhatsApp da loja ou pela conversa da sua conta. Leve um documento e o código do pedido, se tiver.',
    sortOrder: 40,
    active: true,
  },
  {
    slug: 'formas-pagamento',
    question: 'Quais são as formas de pagamento?',
    answer:
      'Hoje a loja trabalha com Pix combinado pelo WhatsApp, como está no rodapé. No carrinho, os métodos de pagamento online aparecem na coluna Formas de Pagamento; enquanto um método estiver marcado como “Em breve”, ele ainda não está liberado. Não pague por links ou chaves enviados fora dos canais oficiais da loja sem confirmar antes.',
    sortOrder: 50,
    active: true,
  },
  {
    slug: 'troca-devolucao-garantia',
    question: 'E se o produto vier com defeito ou eu quiser trocar?',
    answer:
      'Avise a loja o quanto antes, pelo WhatsApp ou pela conversa da sua conta, contando o que aconteceu e guardando o produto e a embalagem. Cada caso é analisado: produto com defeito de fabricação segue a garantia informada na venda, e troca por arrependimento depende do estado do item e do prazo legal. Não prometemos troca automática sem análise, mas você terá retorno com a solução do caso.',
    sortOrder: 60,
    active: true,
  },
  {
    slug: 'produto-sem-estoque',
    question: 'O produto que eu quero está sem estoque. E agora?',
    answer:
      'Quando um item aparece como “Indisponível”, ele está sem estoque no momento. Fale com a loja pelo WhatsApp ou pela conversa da sua conta para saber se há previsão de reposição ou um modelo parecido disponível. Não fazemos reserva sem combinação prévia com a loja.',
    sortOrder: 70,
    active: true,
  },
  {
    slug: 'endereco-errado',
    question: 'Informei o endereço ou o CEP errado. E agora?',
    answer:
      'Avise o quanto antes, antes do envio, pela conversa da sua conta ou pelo WhatsApp, com o endereço correto. Se o pedido ainda não saiu, ajustamos sem custo. Depois do envio, pode haver custo e prazo extras para redirecionar, conforme a zona de entrega.',
    sortOrder: 80,
    active: true,
  },
  {
    slug: 'falar-com-a-loja',
    question: 'Como falo com a loja se minha dúvida não estiver aqui?',
    answer:
      'Você pode chamar no WhatsApp da loja, no rodapé do site, ou usar o link discreto “Ainda ficou alguma dúvida?” nesta página. Para conversar aqui no site, é preciso entrar ou criar uma conta: assim a conversa fica salva na sua conta e no admin da loja, e você pode voltar depois para ler a resposta sem preencher nome e contato de novo.',
    sortOrder: 90,
    active: true,
  },
];
