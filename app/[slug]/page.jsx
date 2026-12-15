import { notFound } from 'next/navigation';
import { getPageBySlug, constructMetadata } from '../../lib/strapi';
import DiscoveryPage from '../../components/Discovery/DiscoveryPage';
import { isDynamicTemplate, pageUrl, RESERVED_SLUGS } from '../../lib/dynamicPages';

/**
 * /<slug>: any published Strapi Pages entry whose Page Template is
 * discovery, service or landing (lib/dynamicPages.js), e.g. /ai-discovery,
 * /paid-discovery. Built on first request and cached (ISR); Strapi calls
 * /revalidate on every save/publish, so a new page is live immediately.
 * Fixed routes (/blog, /contact, /organic-discovery…) always win over this one.
 */
export const revalidate = 3600;

// Empty list (as /blog/[slug]): nothing is built ahead, but each page is
// cached (ISR) after its first request instead of rendered every time.
export function generateStaticParams() {
    return [];
}

async function loadPage(slug) {
    if (!slug || RESERVED_SLUGS.has(slug) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
    const page = await getPageBySlug(slug);
    // Unpublished / "Page Live" off -> null; standard pages (home, blog…) and
    // the empty stand-in returned while Strapi is unreachable have no dynamic template.
    return page && isDynamicTemplate(page.template) ? page : null;
}

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const page = await loadPage(slug);
    if (!page) notFound();
    const url = pageUrl(page.slug || slug);
    const base = page.seo ? constructMetadata(page.seo) : { title: `${page.title} · ROI Mantra` };
    return {
        ...base,
        // Self-referencing canonical: the clean URL, whatever query string the visitor arrived with.
        alternates: { canonical: url },
        openGraph: { ...(base.openGraph ?? {}), url, title: base.title, ...(base.description ? { description: base.description } : {}) },
    };
}

export default async function DynamicPage({ params }) {
    const { slug } = await params;
    const page = await loadPage(slug);
    if (!page) notFound();
    return <DiscoveryPage page={page} url={pageUrl(page.slug || slug)} name={page.title} />;
}
