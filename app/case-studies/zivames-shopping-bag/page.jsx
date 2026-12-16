import { notFound } from 'next/navigation';
import ZivameCaseStudy from '../../../components/CaseStudies/Zivame/ZivameCaseStudy';
import { getCaseStudy } from '../../../lib/strapi';
import { ORG, ORG_ID, SITE_URL, WEBSITE_ID } from '../../../lib/structuredData';
import { jsonLdString } from '../../../lib/faq';

// Hand-built interactive case study. This static route takes precedence over
// the generic /case-studies/[slug] view. Its Strapi entry (Case Studies,
// slug "zivames-shopping-bag", backend `npm run seed:zivame`) lists it on
// /case-studies, sitemap.xml and /llms-full.txt; unpublishing it or switching
// "Show on Website" off takes this page down too.
// Cached (ISR) like the other case studies.
export const revalidate = 3600;

const SLUG = 'zivames-shopping-bag';
const PAGE_URL = `${SITE_URL}/case-studies/${SLUG}`;
const TITLE = "Zivame's Shopping Bag — E-Commerce & Marketplace Growth Case Study | ROI Mantra";
const HEADLINE = "Zivame's Shopping Bag: E-Commerce & Marketplace Growth Case Study";
const DESCRIPTION =
    'How ROI Mantra grew intimatewear brand Zivame across its app, Myntra and Flipkart: Google ROAS from 4X to 11.8X, 3.6× marketplace revenue, +221% marketplace orders and ad cost of sale cut by more than half.';
const COVER = `${SITE_URL}/images/case-studies/${SLUG}/cover.jpg`;
const COVER_ALT = 'Zivame boxes, a shopping basket and lingerie on a pink background';
const DATE_PUBLISHED = '2026-12-16';

export const metadata = {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    alternates: { canonical: PAGE_URL },
    openGraph: {
        type: 'article',
        url: PAGE_URL,
        title: TITLE,
        description: DESCRIPTION,
        siteName: 'ROI Mantra',
        images: [{ url: COVER, width: 1200, height: 800, alt: COVER_ALT }],
    },
    twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: [COVER] },
};

function jsonLd(updatedAt) {
    const org = { '@type': 'Organization', '@id': ORG_ID, name: ORG.name, url: SITE_URL };
    const article = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        '@id': `${PAGE_URL}#article`,
        headline: HEADLINE,
        alternativeHeadline: 'Zivame came in for ads. It checked out with the whole business.',
        genre: 'Case study',
        description: DESCRIPTION,
        image: [COVER],
        datePublished: DATE_PUBLISHED,
        dateModified: updatedAt || DATE_PUBLISHED,
        author: org,
        publisher: org,
        about: { '@type': 'Organization', name: 'Zivame', url: 'https://www.zivame.com' },
        keywords: 'Zivame, e-commerce growth, marketplace ads, Myntra, Flipkart, Google Ads ROAS, Meta remarketing, case study',
        mainEntityOfPage: { '@type': 'WebPage', '@id': PAGE_URL },
        url: PAGE_URL,
        inLanguage: 'en',
        isPartOf: { '@id': WEBSITE_ID },
    };
    const breadcrumbs = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: 'Case Studies', item: `${SITE_URL}/case-studies` },
            { '@type': 'ListItem', position: 3, name: "Zivame's Shopping Bag", item: PAGE_URL },
        ],
    };
    return [article, breadcrumbs];
}

export default async function ZivameShoppingBagPage() {
    // Unpublished, or "Show on Website" switched off in Strapi -> 404.
    const detail = await getCaseStudy(SLUG);
    if (!detail?.caseStudy) notFound();

    return (
        <main className="zivame-cs-main">
            {jsonLd(detail.caseStudy.updatedAt).map((schema) => (
                <script key={schema['@type']} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(schema) }} />
            ))}
            <ZivameCaseStudy />
        </main>
    );
}
