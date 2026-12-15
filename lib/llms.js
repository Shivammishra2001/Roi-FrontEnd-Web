/**
 * /llms.txt and /llms-full.txt (https://llmstxt.org): plain Markdown about
 * ROI Mantra for AI assistants and answer engines.
 *  - llmsTxt(): the short index (brand, expertise, key URLs, contact).
 *  - llmsFullTxt(): the index plus the live content from Strapi: services,
 *    every case study, and recent blog posts with key points and FAQs.
 * All CMS text goes through toText(): HTML tags, scripts/styles and entities
 * are removed, so the output is clean text.
 */
import { SITE_URL, ORG } from './structuredData';

const ENTITIES = {
    amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…',
    lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', bull: '•', middot: '·',
    copy: '©', reg: '®', trade: '™', deg: '°', times: '×', rarr: '→', larr: '←', uarr: '↑', darr: '↓',
    shy: '', zwj: '', zwnj: '',
};

const decodeEntities = (s) =>
    s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
        if (e[0] === '#') {
            const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
            return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : '';
        }
        return ENTITIES[e.toLowerCase()] ?? m;
    });

/** HTML (or plain text) -> one clean line of text: no tags, no entities, single spaces. */
export function toText(value) {
    if (typeof value !== 'string') return '';
    const noTags = value
        .replace(/<(script|style|noscript|iframe|svg)\b[\s\S]*?<\/\1\s*>/gi, ' ')
        .replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/<[^>]*>/g, ' ');
    return decodeEntities(noTags)
        .replace(/[­​-‍﻿]/g, '') // soft hyphens, zero-width chars
        .replace(/[<>]/g, '') // a stray "<" or ">" left in the text can't look like a tag
        .replace(/\s+/g, ' ')
        .trim();
}

/** The text of every <h2> in an article: its key points, in order. */
export function articleHeadings(html) {
    if (typeof html !== 'string') return [];
    return [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2\s*>/gi)].map((m) => toText(m[1])).filter(Boolean);
}

const url = (path) => `${SITE_URL}${path}`;
const day = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : '');
const sentence = (s) => (s && !/[.!?…]$/.test(s) ? `${s}.` : s);
/** Markdown link text can't contain unbalanced brackets. */
const linkText = (s) => toText(s).replace(/[[\]]/g, '');

const OVERVIEW = `# ${ORG.name}

> ${ORG.name} is a digital marketing agency that runs organic, paid and AI discovery as one system: SEO, Answer Engine Optimization (AEO), Generative Engine Optimization (GEO), pay-per-click (PPC) and performance marketing, content, and web & conversion engineering. Offices in Noida (Delhi NCR), India and the USA; clients include healthcare, e-commerce, hospitality and real-estate brands.

Buyers no longer search in one place: they Google, ask ChatGPT, scroll past ads, read Reddit threads and reviews. ${ORG.name} builds one discovery strategy across all of those surfaces and measures it against business outcomes (pipeline, revenue, category share) rather than channel metrics.

## Core expertise

- **Search Engine Optimization (SEO):** technical, on-page, local and e-commerce SEO; content and digital PR that earns rankings and links.
- **Answer Engine Optimization (AEO) & Generative Engine Optimization (GEO):** making brands the cited answer in Google AI Overviews, ChatGPT, Perplexity, Gemini and other AI assistants, through structured data, entity and knowledge-graph work, and answer-ready content.
- **Pay-Per-Click (PPC) & Performance Marketing:** Google, Meta, YouTube, programmatic and retargeting campaigns, with every rupee tied to an outcome.
- **Web & Conversion Engineering:** fast, search-ready websites, and conversion rate optimization (CRO) that turns visits into leads and sales.
- **Content, Social & App Store Optimization:** content marketing, social media, and ASO.
`;

const KEY_PAGES = `## Key pages

- [Home](${url('/')}): what ${ORG.name} does: organic, paid and AI discovery as one system.
- [Organic Discovery](${url('/organic-discovery')}): the flagship service: SEO, AEO and GEO across search engines, video, communities, earned media, the knowledge layer, and local & social.
- [Case Studies](${url('/case-studies')}): client results by industry (healthcare, e-commerce, hospitality, real estate).
- [Blog](${url('/blog')}): articles on SEO, AEO, GEO, AI search and performance marketing.
- [About Us](${url('/about-us')}): the team, offices and history.
- [Contact](${url('/contact')}): start a conversation.
`;

const CONTACT = `## Contact

- Email: [${ORG.email}](mailto:${ORG.email})
- Phone: [+91 96500-95232](tel:+919650095232)
- Contact form: ${url('/contact')}
- India office: A61/B4, Spring Meadows Business Park, Sector 63, Noida, Uttar Pradesh, India
- USA office: 100 Horizon Center Blvd, Hamilton Township, NJ 08691, USA
`;

/** The short /llms.txt. */
export function llmsTxt() {
    return `${OVERVIEW}
${KEY_PAGES}
${CONTACT}
## Optional

- [Full content for LLMs](${url('/llms-full.txt')}): services, every case study, and recent blog posts with key points and FAQs, as plain text.
- [Sitemap](${url('/sitemap.xml')}): every public URL.
`;
}

/**
 * One Discovery-design page (Organic Discovery, or a dynamic /<slug> page)
 * -> Markdown: intro, description, how it works, surfaces/channels, the
 * "in the age of AI" note, comparison tables and FAQs.
 */
function discoveryPageMarkdown(page, { name, path }) {
    const out = [];
    const sections = page?.sections ?? [];
    const visible = sections.filter((s) => s.isEnabled !== false);
    const pick = (c) => visible.find((s) => s.__component === c);

    const hero = pick('sections.discovery-hero');
    out.push(`### [${linkText(name)}](${url(path)})`, '');
    const intro = [toText(hero?.headingLine1), toText(hero?.headingLine2)].filter(Boolean).join(' ');
    if (intro) out.push(intro, '');
    const desc = toText(page?.seo?.metaDescription);
    if (desc) out.push(sentence(desc), '');

    const how = pick('sections.discovery-how-it-works');
    if (how?.steps?.length) {
        out.push(`**${toText(how.heading) || 'How it works'}**`, '');
        for (const s of how.steps) out.push(`${toText(s.number) || '-'}. **${toText(s.title)}:** ${toText(s.description)}`);
        out.push('');
    }
    const surfaces = pick('sections.discovery-surfaces');
    if (surfaces?.surfaces?.length) {
        out.push(`**${toText(surfaces.heading) || 'Where discovery happens'}**`, '');
        for (const s of surfaces.surfaces) {
            const tags = [...new Set((s.tags ?? []).map(toText).filter(Boolean))];
            out.push(`- **${toText(s.title)}:** ${tags.join(', ')}`);
        }
        out.push('');
    }
    const ai = pick('sections.discovery-ai');
    if (ai) {
        const line = [toText(ai.heading), toText(ai.headingHighlight), toText(ai.body), toText(ai.secondaryText)].filter(Boolean).join(' ');
        if (line) out.push(`**${toText(ai.eyebrow) || 'Organic in the age of AI'}:** ${line}`, '');
    }
    for (const t of visible.filter((s) => s.__component === 'sections.discovery-comparison')) {
        const heads = (t.columns ?? []).map(toText);
        const rows = (t.rows ?? []).filter((r) => toText(r?.label));
        if (!rows.length) continue;
        out.push(`**${toText(t.heading) || 'Comparison'}**`, '');
        for (const r of rows) {
            const cells = (r.cells ?? []).map(toText).map((c, i) => (heads[i + 1] ? `${heads[i + 1]}: ${c}` : c)).filter(Boolean);
            out.push(`- **${toText(r.label)}:** ${cells.join('; ')}`);
        }
        out.push('');
    }
    const faqs = (page?.faqs ?? [])
        .map((f) => ({ q: toText(f?.question), a: toText(f?.answer) }))
        .filter((f) => f.q && f.a);
    if (faqs.length) {
        out.push('FAQs:', '');
        for (const f of faqs) out.push(`- **Q: ${f.q}**`, `  A: ${f.a}`);
        out.push('');
    }
    return out;
}

/** Organic Discovery + dynamic Discovery/Service pages + home "three pillars" + footer capabilities -> Markdown. */
function servicesSection({ discoveryPage, dynamicPages = [], homePage, global }) {
    const out = ['## Services', ''];
    out.push(...discoveryPageMarkdown(discoveryPage, { name: 'Organic Discovery', path: '/organic-discovery' }));
    for (const page of dynamicPages) {
        if (!page?.slug) continue;
        out.push(...discoveryPageMarkdown(page, { name: toText(page.title) || page.slug, path: `/${encodeURIComponent(page.slug)}` }));
    }

    const pillars = (homePage?.sections ?? []).find((s) => s.__component === 'sections.three-pillars')?.pillars ?? [];
    if (pillars.length) {
        out.push('### The three discovery pillars', '');
        for (const p of pillars) {
            const name = toText(p.tag).replace(/^\d+\s*\/\s*/, '') || toText(p.title);
            const items = (p.listItems ?? []).map((i) => toText(i.label)).filter(Boolean);
            out.push(`- **${name}:** ${sentence(toText(p.title))}${items.length ? ` ${items.join(', ')}.` : ''}`);
        }
        out.push('');
    }

    const capabilities = (global?.footer?.footerLinkColumns ?? [])
        .filter((c) => /capabilit/i.test(c?.columnTitle ?? ''))
        .flatMap((c) => c.links ?? [])
        .map((l) => toText(l.label))
        .filter(Boolean);
    if (capabilities.length) out.push(`**All capabilities:** ${capabilities.join(', ')}.`, '');
    return out.join('\n');
}

function caseStudiesSection(caseStudies) {
    const out = ['## Case studies', '', `Index: ${url('/case-studies')}`, ''];
    for (const c of caseStudies) {
        if (!c?.slug || !c?.title) continue;
        out.push(`### [${linkText(c.title)}](${url(`/case-studies/${encodeURIComponent(c.slug)}`)})`, '');
        const facts = [
            ['Client', toText(c.client)],
            ['Sector', toText(c.sector)],
            ['Services', (c.servicesList ?? []).map((s) => toText(s.text)).filter(Boolean).join(', ') || toText(c.cardCategory)],
        ].filter(([, v]) => v);
        for (const [k, v] of facts) out.push(`- ${k}: ${v}`);
        if (facts.length) out.push('');
        const summary = toText(c.summary) || toText(c.cardSubtitle);
        if (summary) out.push(sentence(summary), '');
        const goals = (c.strategicObjectives ?? []).map((o) => toText(o.text)).filter(Boolean);
        if (goals.length) out.push('Objectives:', ...goals.map((g) => `- ${g}`), '');
        const results = (c.impactMetrics?.length ? c.impactMetrics : c.cardMetrics ?? [])
            .map((m) => [toText(m.label), toText(m.value), toText(m.fromTo), toText(m.description)].filter(Boolean))
            .filter((m) => m.length >= 2)
            .map(([label, value, ...rest]) => `- ${label}: ${value}${rest.length ? ` (${rest.join('; ')})` : ''}`);
        if (results.length) out.push('Results:', ...results, '');
    }
    return out.join('\n');
}

function blogSection(posts) {
    const out = ['## Recent blog posts', '', `Index: ${url('/blog')}`, ''];
    for (const p of posts) {
        if (!p?.slug || !p?.title) continue;
        out.push(`### [${linkText(p.title)}](${url(`/blog/${encodeURIComponent(p.slug)}`)})`, '');
        const meta = [
            day(p.date) && `Published: ${day(p.date)}`,
            day(p.updatedAt) && day(p.updatedAt) !== day(p.date) && `Updated: ${day(p.updatedAt)}`,
            toText(p.blog_category?.name) && `Category: ${toText(p.blog_category.name)}`,
        ].filter(Boolean);
        if (meta.length) out.push(meta.join(' · '), '');
        const summary = toText(p.seo?.metaDescription) || toText(p.excerpt) || toText(p.content).slice(0, 300);
        if (summary) out.push(`Summary: ${sentence(summary)}`, '');
        const points = articleHeadings(p.content);
        if (points.length) out.push('Key points:', ...points.map((h) => `- ${h}`), '');
        const faqs = (p.faqs ?? [])
            .map((f) => ({ q: toText(f?.question), a: toText(f?.answer) }))
            .filter((f) => f.q && f.a);
        if (faqs.length) {
            out.push('FAQs:', '');
            for (const f of faqs) out.push(`- **Q: ${f.q}**`, `  A: ${f.a}`);
            out.push('');
        }
    }
    return out.join('\n');
}

/**
 * The long /llms-full.txt, from live Strapi content.
 * @param {{ global?: any, homePage?: any, discoveryPage?: any, dynamicPages?: any[], caseStudies?: any[], posts?: any[] }} data
 */
export function llmsFullTxt({ global, homePage, discoveryPage, dynamicPages = [], caseStudies = [], posts = [] }) {
    const generated = new Date().toISOString().slice(0, 10);
    return [
        OVERVIEW,
        KEY_PAGES,
        servicesSection({ discoveryPage, dynamicPages, homePage, global }),
        caseStudiesSection(caseStudies),
        blogSection(posts),
        CONTACT,
        `---\n\nSource: ${SITE_URL} (content from the site's CMS, refreshed when it changes). Generated ${generated}. Short version: ${url('/llms.txt')}\n`,
    ]
        .join('\n')
        .replace(/\n{3,}/g, '\n\n');
}
