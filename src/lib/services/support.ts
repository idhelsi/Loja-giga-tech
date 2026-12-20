import 'server-only';

// DTOs mínimos do suporte: cliente só vê as próprias conversas e a
// pergunta de origem; nunca tokenHash, contato legado ou dados de outro
// cliente. O admin recebe cliente/legado e origem para poder responder.
export const supportThreadSelect = {
  id: true,
  message: true,
  status: true,
  faqId: true,
  faqQuestion: true,
  faq: {select: {id: true, question: true}},
  createdAt: true,
  updatedAt: true,
  replies: {
    orderBy: {createdAt: 'asc' as const},
    select: {id: true, author: true, body: true, createdAt: true},
  },
};

type ThreadRow = {
  id: string;
  message: string;
  status: string;
  faqId: string | null;
  faqQuestion: string | null;
  faq: {id: string; question: string} | null;
  createdAt: Date;
  updatedAt: Date;
  replies: {id: string; author: string; body: string; createdAt: Date}[];
};

export function supportThreadDto(row: ThreadRow) {
  return {
    id: row.id,
    message: row.message,
    status: row.status,
    faqId: row.faqId,
    faqQuestion: row.faqQuestion || row.faq?.question || null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    replies: row.replies.map((r) => ({
      id: r.id,
      author: r.author,
      body: r.body,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export const faqSelect = {
  id: true,
  slug: true,
  question: true,
  answer: true,
  sortOrder: true,
  active: true,
  createdAt: true,
  updatedAt: true,
};

type FaqRow = {
  id: string;
  slug: string;
  question: string;
  answer: string;
  sortOrder: number;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export function faqDto(row: FaqRow, admin = false) {
  const base = {
    id: row.id,
    question: row.question,
    answer: row.answer,
    sortOrder: row.sortOrder,
  };
  if (!admin) return base;
  return {
    ...base,
    slug: row.slug,
    active: row.active,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function faqSlug(question: string) {
  const slug = question
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
    .replace(/-$/g, '');
  return slug || 'pergunta';
}
