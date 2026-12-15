/**
 * Dynamic pages: Strapi Pages entries whose "Page Template" is discovery,
 * service or landing are served at /<slug> by app/[slug]/page.jsx, in the
 * Organic Discovery design (components/Discovery/DiscoveryPage.jsx), and
 * listed in sitemap.xml and /llms-full.txt. Create one in Strapi Admin ->
 * Pages, set the template, publish: it is live right away (Strapi calls
 * /revalidate).
 *
 * Every other Pages entry ("standard": home, blog, contact…) has its own
 * fixed route and is never served by /<slug>.
 */
import { SITE_URL } from './structuredData';

export const DYNAMIC_TEMPLATES = ['discovery', 'service', 'landing'];

export const isDynamicTemplate = (template) => DYNAMIC_TEMPLATES.includes(template);

/**
 * Paths the app routes itself (app/*). Next.js would route these to their
 * own pages anyway; listing them keeps them out of the sitemap and
 * llms-full.txt as dynamic pages too. Strapi refuses these slugs for
 * dynamic pages (Roi-BackEnd-Web src/utils/slug.ts) - keep the two in sync.
 */
export const RESERVED_SLUGS = new Set([
    'home', 'about', 'about-us', 'blog', 'case-studies', 'contact', 'thank-you', 'privacy-policy',
    'terms-and-conditions', 'organic-discovery', 'revalidate', 'sitemap.xml', 'robots.txt', 'llms.txt', 'llms-full.txt',
]);

/** Absolute, self-referencing URL of a dynamic page. */
export const pageUrl = (slug) => `${SITE_URL}/${encodeURIComponent(slug)}`;
