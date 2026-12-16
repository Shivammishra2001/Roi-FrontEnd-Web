import { notFound } from 'next/navigation';
import "@/public/styles/Blog.css";

import CaseStudyDetailHeroSection from "../CaseStudyDetail/CaseStudyDetailHeroSection";
// import MetricsSection from "../CaseStudyDetail/MetricsSection";
import CaseIntroSection from "../CaseStudyDetail/CaseIntroSection";
import CaseObjectivesSection from "../CaseStudyDetail/CaseObjectivesSection";
import ServicesDeployed from "../CaseStudyDetail/ServicesDeployed";
import CaseImpactSection from "../CaseStudyDetail/CaseImpactSection";
// import CaseRelatedSection from "../CaseStudyDetail/CaseRelatedSection";
import CaseNumberSection from "../CaseStudyDetail/CaseNumberSection";
// import ResultsSection from "../CaseStudyDetail/ResultsSection"
import ShoppingBagCaseStudy from "../../../components/CaseStudies/ShoppingBag/ShoppingBagCaseStudy";
import { getCaseStudy, getCaseStudyDetailSettings, constructMetadata } from "../../../lib/strapi";
import { toCaseStudy, caseStudyDescription } from "../../../lib/caseStudies";
import { SITE_URL as CANONICAL_ORIGIN, caseStudyJsonLd, breadcrumbJsonLd } from "../../../lib/structuredData";
import { jsonLdString } from "../../../lib/faq";

// Cached (ISR): no slugs are built ahead; each is rendered on its first
// visit, then re-built at most hourly, and right away when Strapi content
// is saved or published (app/revalidate/route.js).
export const revalidate = 3600;

export function generateStaticParams() {
    return [];
}

// Open Graph needs absolute image URLs; Strapi media are root-relative.
const SITE_URL = (process.env.NEXT_PUBLIC_STRAPI_URL || '').replace(/\/$/, '');
const absolute = (url) => (url && url.startsWith('/') && SITE_URL ? `${SITE_URL}${url}` : url);
const siteAbsolute = (url) => (url && url.startsWith('/') ? `${CANONICAL_ORIGIN}${url}` : url);

/**
 * Case Studies with Page Design "shopping-bag" (and its content filled in)
 * render the interactive shop design instead of the standard page.
 */
const isShoppingBag = (raw) => raw?.template === 'shopping-bag' && raw?.interactive && typeof raw.interactive === 'object';

async function loadCaseStudy(params) {
  const { slug } = await params;
  const detail = await getCaseStudy(slug);
  const raw = detail?.caseStudy ?? null;
  return { slug, raw, item: toCaseStudy(raw), seo: raw?.seo ?? null };
}

export async function generateMetadata({ params }) {
  const { slug, raw, item, seo } = await loadCaseStudy(params);
  if (!item) return { title: 'Case Study Not Found | ROI Mantra' };

  if (isShoppingBag(raw)) {
    // Interactive design: title/description/share image straight from SEO, self canonical.
    const url = `${CANONICAL_ORIGIN}/case-studies/${encodeURIComponent(item.slug || slug)}`;
    const title = seo?.metaTitle?.trim() || `${item.title} | ROI Mantra Case Studies`;
    const description = seo?.metaDescription?.trim() || caseStudyDescription(item);
    const image = siteAbsolute(seo?.ogImage?.url || item.image);
    const imageAlt = seo?.ogImage?.alt || item.alt;
    return {
      ...constructMetadata(seo),
      title: { absolute: title },
      description,
      alternates: { canonical: url },
      openGraph: {
        type: 'article',
        url,
        title,
        description,
        siteName: 'ROI Mantra',
        ...(image ? { images: [{ url: image, alt: imageAlt }] } : {}),
      },
      twitter: { card: 'summary_large_image', title, description, ...(image ? { images: [image] } : {}) },
    };
  }

  const title = `${item.title} | ROI Mantra Case Studies`;
  const description = caseStudyDescription(item);
  const image = absolute(item.heroImage || item.image);
  return {
    title,
    description,
    openGraph: {
      type: 'article',
      title,
      description,
      ...(image ? { images: [{ url: image, alt: item.alt }] } : {}),
    },
    // A filled-in SEO component in Strapi overrides the generated values.
    ...constructMetadata(seo),
  };
}

function ShoppingBagPage({ slug, raw, item, seo }) {
  const url = `${CANONICAL_ORIGIN}/case-studies/${encodeURIComponent(item.slug || slug)}`;
  // Receipt results = Impact Figures ("Before → After" if filled, else "Change").
  const wins = (raw.impactMetrics ?? [])
    .map((m) => ({ label: m?.label, value: m?.fromTo || m?.value }))
    .filter((m) => m.label && m.value);
  const schemas = [
    caseStudyJsonLd({
      url,
      title: item.title,
      description: seo?.metaDescription || caseStudyDescription(item),
      image: seo?.ogImage?.url || item.image,
      datePublished: raw.createdAt || undefined,
      dateModified: raw.updatedAt || undefined,
      client: item.client,
      keywords: seo?.keywords,
    }),
    breadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'Case Studies', path: '/case-studies' },
      { name: item.title, path: `/case-studies/${encodeURIComponent(item.slug || slug)}` },
    ]),
  ].filter(Boolean);

  return (
    <main className="shopbag-cs-main">
      {schemas.map((schema) => (
        <script key={schema['@type']} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(schema) }} />
      ))}
      <ShoppingBagCaseStudy title={item.title} data={raw.interactive} wins={wins} />
    </main>
  );
}

export default async function CaseStudyDetailPage({ params }) {
  const loaded = await loadCaseStudy(params);
  const currentCase = loaded.item;
  if (!currentCase) return notFound();
  if (isShoppingBag(loaded.raw)) return <ShoppingBagPage {...loaded} />;

  const settings = await getCaseStudyDetailSettings();
  return (
    <main className="case-study-detail-page-wrapper">
      <CaseStudyDetailHeroSection currentCase={currentCase} />

      <CaseIntroSection currentCase={currentCase} />
        {/* <MetricsSection currentCase={currentCase} /> */}

      <CaseObjectivesSection currentCase={currentCase} />

      <CaseImpactSection currentCase={currentCase} />
       <ServicesDeployed currentCase={currentCase} />
        {/* <ResultsSection/> */}
      {/* <CaseRelatedSection currentCase={currentCase} relatedCases={relatedCases} /> */}

      <CaseNumberSection {...(settings?.cta ?? {})} />
    </main>
  );
}
