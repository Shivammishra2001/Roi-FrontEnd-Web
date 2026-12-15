/**
 * GET /llms-full.txt: the full Markdown for LLM ingestion, built from live
 * Strapi content (services, case studies, recent blog posts with key points
 * and FAQs). Cached (ISR) for an hour and refreshed when Strapi content
 * changes (app/revalidate/route.js). Content: lib/llms.js.
 */
import { getCaseStudiesForLlms, getDynamicPageEntries, getGlobal, getPageBySlug, getRecentBlogPostsForLlms } from '../../lib/strapi';
import { llmsFullTxt } from '../../lib/llms';
import { DYNAMIC_TEMPLATES, RESERVED_SLUGS } from '../../lib/dynamicPages';

/** Full content of every live dynamic Discovery/Service/Landing page not hidden from search engines. */
async function getDynamicPagesForLlms() {
  const entries = (await getDynamicPageEntries(DYNAMIC_TEMPLATES)).filter((e) => !e.noIndex && !RESERVED_SLUGS.has(e.slug)).slice(0, 30);
  const pages = await Promise.all(entries.map((e) => getPageBySlug(e.slug)));
  return pages.filter((p) => p && p.slug && DYNAMIC_TEMPLATES.includes(p.template ?? ''));
}

export const revalidate = 3600;

export async function GET() {
  // Strapi down -> these throw, and Next.js keeps serving the last good copy.
  const [global, homePage, discoveryPage, dynamicPages, caseStudies, posts] = await Promise.all([
    getGlobal(),
    getPageBySlug('home'),
    getPageBySlug('organic-discovery'),
    getDynamicPagesForLlms(),
    getCaseStudiesForLlms(),
    getRecentBlogPostsForLlms(30),
  ]);
  return new Response(llmsFullTxt({ global, homePage, discoveryPage, dynamicPages, caseStudies, posts }), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
