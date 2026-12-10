/**
 * GET /llms-full.txt: the full Markdown for LLM ingestion, built from live
 * Strapi content (services, case studies, recent blog posts with key points
 * and FAQs). Cached (ISR) for an hour and refreshed when Strapi content
 * changes (app/revalidate/route.js). Content: lib/llms.js.
 */
import { getCaseStudiesForLlms, getGlobal, getPageBySlug, getRecentBlogPostsForLlms } from '../../lib/strapi';
import { llmsFullTxt } from '../../lib/llms';

export const revalidate = 3600;

export async function GET() {
  // Strapi down -> these throw, and Next.js keeps serving the last good copy.
  const [global, homePage, discoveryPage, caseStudies, posts] = await Promise.all([
    getGlobal(),
    getPageBySlug('home'),
    getPageBySlug('organic-discovery'),
    getCaseStudiesForLlms(),
    getRecentBlogPostsForLlms(30),
  ]);
  return new Response(llmsFullTxt({ global, homePage, discoveryPage, caseStudies, posts }), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
