/**
 * Discovery pages: entries of the Strapi "Discovery" collection
 * (api::discovery-page) are served at /<slug> by app/[slug]/page.jsx, in the
 * Discovery design (components/Discovery/DiscoveryPage.jsx), and listed in
 * sitemap.xml and /llms-full.txt. Create one in Strapi Admin -> Discovery,
 * publish: it is live right away (Strapi calls /revalidate).
 * /organic-discovery is a Discovery entry too, with its own route
 * (app/organic-discovery) for its built-in fallback copy.
 */
import { SITE_URL } from './structuredData';

/**
 * Paths the app routes to its own non-Discovery pages (app/*). Strapi refuses
 * these slugs for Discovery pages (Roi-BackEnd-Web src/utils/slug.ts,
 * RESERVED_DISCOVERY_PATHS) - keep the two in sync.
 */
export const SITE_ROUTES = new Set([
    'home', 'about', 'about-us', 'blog', 'case-studies', 'contact', 'thank-you', 'privacy-policy',
    'terms-and-conditions', 'revalidate', 'sitemap.xml', 'robots.txt', 'llms.txt', 'llms-full.txt',
    'api', 'admin', 'uploads',
]);

/** Discovery pages with their own route, never served by app/[slug]. */
export const OWN_ROUTE_DISCOVERY_SLUGS = new Set(['organic-discovery']);

/** Slugs app/[slug] never serves. */
export const RESERVED_SLUGS = new Set([...SITE_ROUTES, ...OWN_ROUTE_DISCOVERY_SLUGS]);

/** Absolute, self-referencing URL of a Discovery page. */
export const pageUrl = (slug) => `${SITE_URL}/${encodeURIComponent(slug)}`;
