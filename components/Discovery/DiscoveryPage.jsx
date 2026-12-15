import SectionRenderer from '../sections/SectionRenderer';
import { DISCOVERY_SECTIONS } from '../sections/registry/discovery';
import { BuiltInCopyProvider } from './BuiltInCopy';
import DiscoveryFaqSection from './DiscoverySection/DiscoveryFaqSection';
import { serviceJsonLd, webPageJsonLd } from '../../lib/structuredData';
import { cleanFaqs, faqPageJsonLd, jsonLdString } from '../../lib/faq';

// Each section has a "Show on Page" switch in Strapi (isEnabled); a section
// switched off is not rendered. Missing = shown.
const isVisible = (section) => section?.isEnabled !== false;
const clean = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');

const JsonLd = ({ data }) =>
    data ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(data) }} /> : null;

/**
 * A page built from Strapi Discovery sections: /organic-discovery and every
 * dynamic Discovery / Service / Landing page at /<slug> (app/[slug]).
 *
 *  - Sections render in order with the Discovery design; the page's FAQs
 *    (if any) go just above the closing CTA, or at the end without one.
 *  - Structured data: WebPage always; Service for discovery/service pages
 *    (its offers are the page's surfaces/channels); FAQPage only when the
 *    page has at least one complete FAQ.
 *  - `builtInCopy`: blank optional fields fall back to Organic Discovery's
 *    built-in text. On for /organic-discovery only; dynamic pages show
 *    exactly what Strapi holds.
 *  - `fallback`: rendered when the page has no visible sections (e.g.
 *    Strapi unreachable on /organic-discovery).
 */
export default function DiscoveryPage({ page, url, name, serviceType, builtInCopy = false, fallback = null }) {
    const sections = (Array.isArray(page?.sections) ? page.sections : []).filter(isVisible);
    const faqs = cleanFaqs(page?.faqs);
    const template = page?.template || 'discovery';
    const description = clean(page?.seo?.metaDescription);

    const surfaces = sections.find((s) => s.__component === 'sections.discovery-surfaces')?.surfaces ?? [];
    const serviceLd =
        template === 'landing'
            ? null
            : serviceJsonLd({
                  name,
                  url,
                  serviceType: serviceType || name,
                  description,
                  offers: surfaces
                      .map((s) => ({ name: clean(s.title), description: [...new Set((s.tags ?? []).map(clean).filter(Boolean))].join(', ') }))
                      .filter((o) => o.name),
              });
    const pageLd = webPageJsonLd({
        name: clean(page?.seo?.metaTitle) || name,
        url,
        description,
        dateModified: page?.updatedAt || undefined,
        about: serviceLd ? serviceLd['@id'] : undefined,
    });

    // FAQs sit above the last CTA banner (the page's closing block).
    let ctaAt = -1;
    sections.forEach((s, i) => {
        if (s.__component === 'sections.cta-banner') ctaAt = i;
    });
    const before = ctaAt === -1 ? sections : sections.slice(0, ctaAt);
    const after = ctaAt === -1 ? [] : sections.slice(ctaAt);

    return (
        <main className="discovery-page-wrapper">
            <JsonLd data={pageLd} />
            <JsonLd data={serviceLd} />
            <JsonLd data={faqPageJsonLd(faqs)} />
            {sections.length ? (
                <BuiltInCopyProvider value={builtInCopy}>
                    <SectionRenderer sections={before} components={DISCOVERY_SECTIONS} />
                    <DiscoveryFaqSection faqs={faqs} />
                    <SectionRenderer sections={after} components={DISCOVERY_SECTIONS} />
                </BuiltInCopyProvider>
            ) : (
                fallback
            )}
        </main>
    );
}
