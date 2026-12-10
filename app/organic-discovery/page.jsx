import { getPageBySlug, constructMetadata } from '../../lib/strapi';
import SectionRenderer from '../../components/sections/SectionRenderer';
import { DISCOVERY_SECTIONS } from '../../components/sections/registry/discovery';
import Discovery from '../../components/Discovery/Discovery';
import { notFound } from 'next/navigation';
import { serviceJsonLd, SITE_URL } from '../../lib/structuredData';
import { jsonLdString } from '../../lib/faq';

// Pre-rendered and cached (ISR): re-built at most hourly, and right away
// when Strapi content is saved or published (app/revalidate/route.js).
export const revalidate = 3600;

const FALLBACK_METADATA = {
  title: 'Organic Discovery · ROI Mantra',
  description: 'One asset. Every surface. Measured against the outcome. Organic Discovery by ROI Mantra.',
};

export async function generateMetadata() {
  const data = await getPageBySlug('organic-discovery');
  if (!data) notFound(); // unpublished or "Page Live" switched off
  return data.seo ? constructMetadata(data.seo) : FALLBACK_METADATA;
}

// Each section has a "Show on Page" switch in Strapi (isEnabled); a section
// switched off is not rendered. Missing = shown.
const isVisible = (section) => section.isEnabled !== false;

export default async function OrganicDiscoveryPage() {
  const data = await getPageBySlug('organic-discovery');
  if (!data) notFound(); // unpublished or "Page Live" switched off
  const sections = Array.isArray(data?.sections) ? data.sections : [];

  // Service schema from the page's own content: what it is, and the surfaces it runs on.
  const clean = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
  const surfaces = sections.find((s) => s.__component === 'sections.discovery-surfaces' && isVisible(s))?.surfaces ?? [];
  const serviceLd = serviceJsonLd({
    name: 'Organic Discovery',
    url: `${SITE_URL}/organic-discovery`,
    serviceType: 'Organic search and discovery: SEO, AEO and GEO',
    description: clean(data.seo?.metaDescription) || FALLBACK_METADATA.description,
    offers: surfaces
      .map((s) => ({ name: clean(s.title), description: [...new Set((s.tags ?? []).map(clean).filter(Boolean))].join(', ') }))
      .filter((o) => o.name),
  });

  return (
    <main className="discovery-page-wrapper">
      {serviceLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(serviceLd) }} />}
      {sections.length ? (
        <SectionRenderer sections={sections.filter(isVisible)} components={DISCOVERY_SECTIONS} />
      ) : (
        <Discovery />
      )}
    </main>
  );
}
