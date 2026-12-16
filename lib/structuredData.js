/**
 * schema.org JSON-LD for the site's entity graph:
 *  - organizationGraph(): the sitewide Organization + WebSite (app/layout.js),
 *    the node every other schema points at by @id.
 *  - blogPostingJsonLd(): each /blog/<slug> (alongside its FAQPage, lib/faq.js).
 *  - serviceJsonLd(): service pages (/organic-discovery).
 * Contact details, offices and social profiles come from Strapi (Contact
 * page, Header & Footer); the constants below are only fallbacks.
 */

export const SITE_URL = (process.env.SITE_URL || 'https://www.roimantra.com').replace(/\/+$/, '');
export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

export const ORG = {
    name: 'ROI Mantra',
    email: 'info@roimantra.com',
    telephone: '+91-96500-95232',
    description:
        'ROI Mantra is a digital marketing agency that runs organic, paid and AI discovery as one system: ' +
        'SEO, Answer Engine Optimization (AEO), Generative Engine Optimization (GEO), pay-per-click and ' +
        'performance marketing, content, and web & conversion engineering. Offices in Noida (Delhi NCR), India and the USA.',
    knowsAbout: [
        'Search Engine Optimization',
        'Answer Engine Optimization',
        'Generative Engine Optimization',
        'Performance Marketing',
        'Pay-Per-Click Advertising',
        'Digital Marketing Strategy',
    ],
    // Used when the Contact page has no Noida office.
    address: {
        streetAddress: 'A61/B4, Spring Meadows Business Park, Sector 63',
        addressLocality: 'Noida',
        addressRegion: 'Uttar Pradesh',
        addressCountry: 'IN',
    },
    areaServed: ['India', 'United States'],
};

/** Footer "Capabilities" labels -> the service names used in the schema. */
const CAPABILITY_NAMES = {
    seo: 'Search Engine Optimization (SEO)',
    aeo: 'Answer Engine Optimization (AEO)',
    geo: 'Generative Engine Optimization (GEO)',
    aso: 'App Store Optimization (ASO)',
    performance: 'Performance Marketing',
    social: 'Social Media Marketing',
    content: 'Content Marketing',
    web: 'Web Design & Development',
    cro: 'Conversion Rate Optimization (CRO)',
    ppc: 'Pay-Per-Click Advertising',
};

/** "/uploads/x.svg" -> "https://www.roimantra.com/uploads/x.svg" */
export const absoluteUrl = (u) => {
    if (typeof u !== 'string' || !u.trim()) return undefined;
    if (/^https?:\/\//i.test(u)) return u;
    return `${SITE_URL}${u.startsWith('/') ? '' : '/'}${u}`;
};

const text = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');

/** Every office listed on the Contact page (any section that has `offices` or `regions[].offices`). */
function contactOffices(contactPage) {
    const offices = [];
    for (const s of contactPage?.sections ?? []) {
        for (const o of s?.offices ?? []) offices.push(o);
        for (const r of s?.regions ?? []) for (const o of r?.offices ?? []) offices.push(o);
    }
    return offices;
}

/** "A61/B4, Spring Meadows Business Park, Sector 63, Noida, Uttar Pradesh, India." -> PostalAddress */
function postalAddress(office) {
    const parts = text(office?.address).replace(/\.$/, '').split(',').map((p) => p.trim()).filter(Boolean);
    const city = text(office?.city);
    const at = parts.findIndex((p) => p.toLowerCase() === city.toLowerCase());
    if (!city || at < 1) return { '@type': 'PostalAddress', ...ORG.address };
    const country = parts[parts.length - 1];
    return {
        '@type': 'PostalAddress',
        streetAddress: parts.slice(0, at).join(', '),
        addressLocality: city,
        ...(parts.length - at > 2 ? { addressRegion: parts[at + 1] } : {}),
        addressCountry: /^india$/i.test(country) ? 'IN' : /^(usa|united states)$/i.test(country) ? 'US' : country,
    };
}

/** Sitewide Organization + WebSite, as one @graph. */
export function organizationGraph({ global, contactPage } = {}) {
    const offices = contactOffices(contactPage);
    const noida = offices.find((o) => /noida/i.test(o?.city ?? '') && o?.address);
    const email = offices.map((o) => text(o?.email)).find(Boolean) || ORG.email;

    const sameAs = [
        ...new Set(
            (global?.footer?.socialLinks ?? [])
                .map((l) => text(l?.href || l?.url))
                .filter((u) => /^https?:\/\//i.test(u))
        ),
    ];

    const capabilities = (global?.footer?.footerLinkColumns ?? [])
        .filter((c) => /capabilit/i.test(c?.columnTitle ?? ''))
        .flatMap((c) => c.links ?? [])
        .map((l) => text(l?.label))
        .filter(Boolean);

    const logoUrl = absoluteUrl(global?.navbar?.logoScrolled?.url || global?.navbar?.logoDefault?.url);

    const organization = {
        '@type': 'Organization',
        '@id': ORG_ID,
        name: ORG.name,
        url: SITE_URL,
        ...(logoUrl ? { logo: { '@type': 'ImageObject', url: logoUrl }, image: logoUrl } : {}),
        description: ORG.description,
        email,
        telephone: ORG.telephone,
        address: noida ? postalAddress(noida) : { '@type': 'PostalAddress', ...ORG.address },
        contactPoint: {
            '@type': 'ContactPoint',
            contactType: 'sales',
            telephone: ORG.telephone,
            email,
            url: `${SITE_URL}/contact`,
            availableLanguage: ['English', 'Hindi'],
        },
        areaServed: ORG.areaServed.map((name) => ({ '@type': 'Country', name })),
        knowsAbout: ORG.knowsAbout,
        ...(sameAs.length ? { sameAs } : {}),
        ...(capabilities.length
            ? {
                  hasOfferCatalog: {
                      '@type': 'OfferCatalog',
                      name: 'Digital marketing services',
                      itemListElement: capabilities.map((label) => ({
                          '@type': 'Offer',
                          itemOffered: {
                              '@type': 'Service',
                              name: CAPABILITY_NAMES[label.toLowerCase()] ?? label,
                              provider: { '@id': ORG_ID },
                          },
                      })),
                  },
              }
            : {}),
    };

    const website = {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        url: SITE_URL,
        name: ORG.name,
        publisher: { '@id': ORG_ID },
        inLanguage: 'en',
    };

    return { '@context': 'https://schema.org', '@graph': [organization, website] };
}

/** Article text -> plain text (for a description fallback). */
const plain = (html) =>
    typeof html === 'string'
        ? html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&[a-z]+;|&#\d+;/gi, ' ').replace(/\s+/g, ' ').trim()
        : '';

/** BlogPosting for a /blog/<slug> page. `dateModified` falls back to the post date. */
export function blogPostingJsonLd(post, { url, dateModified } = {}) {
    if (!post?.title || !url) return null;
    const datePublished = text(post.date) || undefined;
    const description = text(post.seo?.metaDescription) || text(post.excerpt) || plain(post.content).slice(0, 160) || undefined;
    const image = absoluteUrl(post.coverImage?.url);
    const authorName = text(post.author);
    const author =
        // "ROI Mantra", "ROI Mantra Team"… is the company byline, not a person.
        !authorName || /roi\s*mantra/i.test(authorName)
            ? { '@type': 'Organization', '@id': ORG_ID, name: ORG.name, url: SITE_URL }
            : { '@type': 'Person', name: authorName };
    const section = text(post.blog_category?.name) || text(post.category);

    return {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        '@id': `${url}#article`,
        headline: text(post.title).slice(0, 110),
        ...(description ? { description } : {}),
        ...(image ? { image: [image] } : {}),
        ...(datePublished ? { datePublished } : {}),
        ...(dateModified || datePublished ? { dateModified: dateModified || datePublished } : {}),
        author,
        publisher: { '@type': 'Organization', '@id': ORG_ID, name: ORG.name, url: SITE_URL },
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        url,
        ...(section ? { articleSection: section } : {}),
        inLanguage: 'en',
        isPartOf: { '@id': WEBSITE_ID },
    };
}

/** Service for a service page, e.g. /organic-discovery. */
export function serviceJsonLd({ name, url, description, serviceType, offers = [] }) {
    if (!name || !url) return null;
    return {
        '@context': 'https://schema.org',
        '@type': 'Service',
        '@id': `${url}#service`,
        name,
        url,
        ...(serviceType ? { serviceType } : {}),
        ...(description ? { description } : {}),
        provider: { '@type': 'Organization', '@id': ORG_ID, name: ORG.name, url: SITE_URL },
        areaServed: ORG.areaServed.map((n) => ({ '@type': 'Country', name: n })),
        ...(offers.length
            ? {
                  hasOfferCatalog: {
                      '@type': 'OfferCatalog',
                      name: `${name}: where it runs`,
                      itemListElement: offers.map((o) => ({
                          '@type': 'Offer',
                          itemOffered: { '@type': 'Service', name: o.name, ...(o.description ? { description: o.description } : {}) },
                      })),
                  },
              }
            : {}),
    };
}

/** WebPage for a CMS-built page (/organic-discovery, dynamic /<slug> pages); points at its Service when it has one. */
export function webPageJsonLd({ name, url, description, dateModified, about }) {
    if (!name || !url) return null;
    return {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name,
        ...(description ? { description } : {}),
        ...(dateModified ? { dateModified } : {}),
        isPartOf: { '@id': WEBSITE_ID },
        publisher: { '@id': ORG_ID },
        ...(about ? { about: { '@id': about } } : {}),
        inLanguage: 'en',
    };
}

/** Article for a case study page (/case-studies/<slug>), about the client. */
export function caseStudyJsonLd({ url, title, description, image, datePublished, dateModified, client, keywords }) {
    if (!title || !url) return null;
    const org = { '@type': 'Organization', '@id': ORG_ID, name: ORG.name, url: SITE_URL };
    const img = absoluteUrl(image);
    return {
        '@context': 'https://schema.org',
        '@type': 'Article',
        '@id': `${url}#article`,
        headline: text(title).slice(0, 110),
        genre: 'Case study',
        ...(description ? { description: text(description) } : {}),
        ...(img ? { image: [img] } : {}),
        ...(datePublished ? { datePublished } : {}),
        ...(dateModified || datePublished ? { dateModified: dateModified || datePublished } : {}),
        author: org,
        publisher: org,
        ...(text(client) ? { about: { '@type': 'Organization', name: text(client) } } : {}),
        ...(text(keywords) ? { keywords: text(keywords) } : {}),
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        url,
        inLanguage: 'en',
        isPartOf: { '@id': WEBSITE_ID },
    };
}

/** BreadcrumbList from [{ name, path }] (paths relative to the site root). */
export function breadcrumbJsonLd(crumbs) {
    const items = (crumbs || []).filter((c) => c?.name && typeof c.path === 'string');
    if (!items.length) return null;
    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: text(c.name), item: absoluteUrl(c.path) })),
    };
}
