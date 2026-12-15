import { getDiscoveryPageBySlug, constructMetadata } from '../../lib/strapi';
import Discovery from '../../components/Discovery/Discovery';
import DiscoveryPage from '../../components/Discovery/DiscoveryPage';
import { notFound } from 'next/navigation';
import { SITE_URL } from '../../lib/structuredData';

// Pre-rendered and cached (ISR): re-built at most hourly, and right away
// when Strapi content is saved or published (app/revalidate/route.js).
export const revalidate = 3600;

const URL = `${SITE_URL}/organic-discovery`;

const FALLBACK_METADATA = {
  title: 'Organic Discovery · ROI Mantra',
  description: 'One asset. Every surface. Measured against the outcome. Organic Discovery by ROI Mantra.',
};

export async function generateMetadata() {
  const data = await getDiscoveryPageBySlug('organic-discovery'); // Strapi -> Discovery
  if (!data) notFound(); // unpublished or "Page Live" switched off
  // Self-referencing canonical, like every dynamic /<slug> page.
  return { ...(data.seo ? constructMetadata(data.seo) : FALLBACK_METADATA), alternates: { canonical: URL } };
}

// Same renderer as the dynamic Discovery pages (app/[slug]), with the
// built-in Organic copy kept as the fallback for blank fields, and the
// built-in layout when Strapi has no sections (or is unreachable).
export default async function OrganicDiscoveryPage() {
  const data = await getDiscoveryPageBySlug('organic-discovery');
  if (!data) notFound(); // unpublished or "Page Live" switched off
  const page = data.seo?.metaDescription ? data : { ...data, seo: { ...(data.seo ?? {}), metaDescription: FALLBACK_METADATA.description } };

  return (
    <DiscoveryPage
      page={{ ...page, template: 'discovery' }}
      url={URL}
      name="Organic Discovery"
      serviceType="Organic search and discovery: SEO, AEO and GEO"
      builtInCopy
      fallback={<Discovery />}
    />
  );
}
