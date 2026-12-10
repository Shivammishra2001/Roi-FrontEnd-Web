/**
 * Blog post FAQs (Strapi Blog Posts -> "faqs", component shared.faq-item:
 * question + plain-text answer). Used by app/blog/[slug]/page.js for the
 * accordion and the FAQPage structured data.
 */

/** Only complete items (both a question and an answer), trimmed. Never throws. */
export function cleanFaqs(faqs) {
  if (!Array.isArray(faqs)) return [];
  return faqs
    .map((f) => ({
      question: typeof f?.question === 'string' ? f.question.trim() : '',
      answer: typeof f?.answer === 'string' ? f.answer.trim() : '',
    }))
    .filter((f) => f.question && f.answer);
}

/** Answer text -> paragraphs (blank lines separate paragraphs, single line breaks are kept). */
export const answerParagraphs = (answer) =>
  answer
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

/**
 * schema.org FAQPage for the given FAQs, or null when none has both a
 * question and an answer (then the page gets no FAQPage script at all).
 */
export function faqPageJsonLd(faqs) {
  const items = cleanFaqs(faqs);
  if (!items.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };
}

/**
 * JSON for a <script type="application/ld+json">: "<" is escaped so text
 * typed in the CMS (e.g. "</script>") can never close the tag early.
 */
export const jsonLdString = (data) => JSON.stringify(data).replace(/</g, '\\u003c');
