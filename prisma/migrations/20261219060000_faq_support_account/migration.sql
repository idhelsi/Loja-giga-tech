-- Perguntas frequentes no admin + conversa de suporte vinculada à conta
-- na Giga Tech (mesmo padrão do wow-ed, adaptado ao nicho). Não existia
-- suporte antes: cria enums/tabelas do zero, sem tocar nos dados atuais.
CREATE TYPE "SupportStatus" AS ENUM ('OPEN', 'ANSWERED');
CREATE TYPE "SupportAuthor" AS ENUM ('VISITOR', 'CUSTOMER', 'ADMIN');

CREATE TABLE "Faq" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Faq_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Faq_slug_key" ON "Faq"("slug");
CREATE INDEX "Faq_active_sortOrder_idx" ON "Faq"("active", "sortOrder");

CREATE TABLE "SupportMessage" (
    "id" TEXT NOT NULL,
    "customerId" TEXT,
    "faqId" TEXT,
    "faqQuestion" TEXT,
    "name" TEXT,
    "contact" TEXT,
    "message" TEXT NOT NULL,
    "status" "SupportStatus" NOT NULL DEFAULT 'OPEN',
    "tokenHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupportMessage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SupportMessage_tokenHash_key" ON "SupportMessage"("tokenHash");
CREATE INDEX "SupportMessage_status_createdAt_idx" ON "SupportMessage"("status", "createdAt");
CREATE INDEX "SupportMessage_customerId_updatedAt_idx" ON "SupportMessage"("customerId", "updatedAt");
CREATE INDEX "SupportMessage_faqId_idx" ON "SupportMessage"("faqId");

CREATE TABLE "SupportReply" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "author" "SupportAuthor" NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupportReply_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SupportReply_threadId_createdAt_idx" ON "SupportReply"("threadId", "createdAt");

ALTER TABLE "SupportMessage" ADD CONSTRAINT "SupportMessage_customerId_fkey"
    FOREIGN KEY ("customerId") REFERENCES "Customer"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "SupportMessage" ADD CONSTRAINT "SupportMessage_faqId_fkey"
    FOREIGN KEY ("faqId") REFERENCES "Faq"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "SupportReply" ADD CONSTRAINT "SupportReply_threadId_fkey"
    FOREIGN KEY ("threadId") REFERENCES "SupportMessage"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- Perguntas iniciais editáveis no admin. ON CONFLICT DO NOTHING: rodar a
-- migration/seed de novo nunca sobrescreve ajustes feitos no admin.
INSERT INTO "Faq" ("id", "slug", "question", "answer", "sortOrder", "active", "createdAt", "updatedAt") VALUES
    ('faq_entrega_boa_vista', 'entrega-boa-vista', 'Vocês entregam em Boa Vista?', 'Sim. Em Boa Vista a entrega é combinada com a loja e o frete aparece no carrinho pelo seu CEP: a tabela atual parte de R$ 10,00 até 1 kg, com adicional por kg extra, e prazo estimado de 1 a 2 dias úteis na entrega econômica. Os valores e prazos vigentes são sempre os mostrados na finalização da compra.', 10, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('faq_frete_cep_peso', 'frete-cep-peso', 'Como o frete é calculado?', 'Pelo CEP de destino e pelo peso total do pedido. Cada produto tem um peso cadastrado; somamos tudo, arredondamos para o kg inteiro seguinte (1,1 kg cobra como 2 kg) e aplicamos a tabela da sua zona: Boa Vista, interior de Roraima, Região Norte ou resto do Brasil. Você pode calcular antes de comprar no botão “Calcular frete e prazo” da página do produto, só com o CEP.', 20, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('faq_prazos_entrega', 'prazos-entrega', 'Quais são os prazos de entrega?', 'Os prazos estimados aparecem junto das opções de entrega no carrinho, em dias úteis: Boa Vista costuma ser o mais rápido, depois interior de Roraima, Região Norte e resto do Brasil. A entrega expressa, quando disponível, reduz o prazo com adicional sobre a econômica. O prazo começa depois da confirmação do pedido e do pagamento combinado.', 30, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('faq_retirada', 'retirada', 'Posso retirar meu pedido?', 'Pode, quando a opção de retirada estiver ativa no carrinho: ela é grátis e não pede endereço. Depois de finalizar, combinamos o local e o horário de retirada pelo WhatsApp da loja ou pela conversa da sua conta. Leve um documento e o código do pedido, se tiver.', 40, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('faq_formas_pagamento', 'formas-pagamento', 'Quais são as formas de pagamento?', 'Hoje a loja trabalha com Pix combinado pelo WhatsApp, como está no rodapé. No carrinho, os métodos de pagamento online aparecem na coluna Formas de Pagamento; enquanto um método estiver marcado como “Em breve”, ele ainda não está liberado. Não pague por links ou chaves enviados fora dos canais oficiais da loja sem confirmar antes.', 50, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('faq_troca_devolucao_garantia', 'troca-devolucao-garantia', 'E se o produto vier com defeito ou eu quiser trocar?', 'Avise a loja o quanto antes, pelo WhatsApp ou pela conversa da sua conta, contando o que aconteceu e guardando o produto e a embalagem. Cada caso é analisado: produto com defeito de fabricação segue a garantia informada na venda, e troca por arrependimento depende do estado do item e do prazo legal. Não prometemos troca automática sem análise, mas você terá retorno com a solução do caso.', 60, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('faq_produto_sem_estoque', 'produto-sem-estoque', 'O produto que eu quero está sem estoque. E agora?', 'Quando um item aparece como “Indisponível”, ele está sem estoque no momento. Fale com a loja pelo WhatsApp ou pela conversa da sua conta para saber se há previsão de reposição ou um modelo parecido disponível. Não fazemos reserva sem combinação prévia com a loja.', 70, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('faq_endereco_errado', 'endereco-errado', 'Informei o endereço ou o CEP errado. E agora?', 'Avise o quanto antes, antes do envio, pela conversa da sua conta ou pelo WhatsApp, com o endereço correto. Se o pedido ainda não saiu, ajustamos sem custo. Depois do envio, pode haver custo e prazo extras para redirecionar, conforme a zona de entrega.', 80, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('faq_falar_com_a_loja', 'falar-com-a-loja', 'Como falo com a loja se minha dúvida não estiver aqui?', 'Você pode chamar no WhatsApp da loja, no rodapé do site, ou usar o link discreto “Ainda ficou alguma dúvida?” nesta página. Para conversar aqui no site, é preciso entrar ou criar uma conta: assim a conversa fica salva na sua conta e no admin da loja, e você pode voltar depois para ler a resposta sem preencher nome e contato de novo.', 90, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("slug") DO NOTHING;
