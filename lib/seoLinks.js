/**
 * SEO link rules for article HTML (blog post bodies), applied at render time.
 *
 * Strapi already applies these before saving (Roi-BackEnd-Web
 * src/utils/seo-links.ts, keep the two in sync); this is the fallback for
 * content that reached the database another way.
 *
 *  - Internal links — href starting with "/", "#", "mailto:", "tel:", or an
 *    http(s) URL on roimantra.com / www.roimantra.com — stay plain dofollow
 *    links: a stray "nofollow" is removed from rel, AI-chat tracking params
 *    are removed from the URL, nothing else changes.
 *  - External links — every other http(s) (or protocol-relative "//") URL —
 *    lose AI-chat tracking params (utm_source=chatgpt.com and its
 *    utm_medium/utm_campaign/... companions) and get
 *    rel="nofollow noopener noreferrer" (merged with any existing rel tokens)
 *    and target="_blank". Duplicate rel/target attributes are collapsed.
 *  - Any other href (relative "page.html", "javascript:", "sms:", none) is
 *    left alone.
 *
 * Only <a> tags that need a change are rewritten; everything else is returned
 * byte-for-byte, and running it twice gives the same result.
 */

const SITE_HOSTS = new Set(['roimantra.com', 'www.roimantra.com']);
const EXTERNAL_REL = ['nofollow', 'noopener', 'noreferrer'];

/** utm_source / utm_medium / utm_campaign values that mean "came from an AI chat tool". */
const AI_SOURCE =
    /(^|[^a-z])(chatgpt|openai|perplexity|claude|anthropic|gemini|bard|copilot|deepseek|grok|phind|you\.com|mistral)([^a-z]|$)/i;
const UTM_PARAM = /^utm_[a-z]+$/i;
const AI_COMPANION_PARAMS = new Set(['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id']);

// <a ...> — quoted attribute values may contain ">".
const A_TAG = /<a(?=[\s>/])((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
const ATTR = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

const safeDecode = (s) => {
    try {
        return decodeURIComponent(s.replace(/\+/g, ' '));
    } catch {
        return s;
    }
};

/** Removes AI-chat tracking params, keeping every other param exactly as written. */
export function cleanTrackingParams(href) {
    const hashAt = href.indexOf('#');
    const beforeHash = hashAt === -1 ? href : href.slice(0, hashAt);
    const hash = hashAt === -1 ? '' : href.slice(hashAt);
    const queryAt = beforeHash.indexOf('?');
    if (queryAt === -1) return href;

    const base = beforeHash.slice(0, queryAt);
    const query = beforeHash.slice(queryAt + 1);
    const sep = query.includes('&amp;') ? '&amp;' : '&';
    const params = query
        .split(/&amp;|&/)
        .filter((p) => p !== '')
        .map((raw) => {
            const eq = raw.indexOf('=');
            const key = safeDecode(eq === -1 ? raw : raw.slice(0, eq)).trim().toLowerCase();
            const value = safeDecode(eq === -1 ? '' : raw.slice(eq + 1));
            return { raw, key, value };
        });

    const fromAi = params.some((p) => p.key === 'utm_source' && AI_SOURCE.test(p.value));
    const kept = params.filter((p) => {
        if (fromAi && AI_COMPANION_PARAMS.has(p.key)) return false;
        // e.g. utm_medium=chatgpt without a utm_source
        if (UTM_PARAM.test(p.key) && AI_SOURCE.test(p.value)) return false;
        return true;
    });
    if (kept.length === params.length) return href;
    return base + (kept.length ? `?${kept.map((p) => p.raw).join(sep)}` : '') + hash;
}

/** 'internal' | 'external' | 'other' */
export function linkKind(href) {
    const h = href.trim();
    if (!h) return 'other';
    if (/^(mailto|tel):/i.test(h) || h.startsWith('#') || (h.startsWith('/') && !h.startsWith('//'))) return 'internal';
    const m = /^(?:https?:)?\/\/([^/?#]*)/i.exec(h);
    if (!m || (!/^https?:/i.test(h) && !h.startsWith('//'))) return 'other';
    const host = m[1].replace(/^[^@]*@/, '').replace(/:\d*$/, '').replace(/\.$/, '').toLowerCase();
    return SITE_HOSTS.has(host) ? 'internal' : 'external';
}

const parseAttrs = (inner) => {
    const attrs = [];
    for (const m of inner.matchAll(ATTR)) {
        const value = m[2] ?? m[3] ?? m[4];
        attrs.push({ name: m[1], value: value === undefined ? null : value });
    }
    return attrs;
};

const serialize = (attrs) =>
    `<a${attrs.map((a) => (a.value === null ? ` ${a.name}` : ` ${a.name}="${a.value.replace(/"/g, '&quot;')}"`)).join('')}>`;

function sanitizeTag(tag, inner) {
    const attrs = parseAttrs(inner);
    const lower = (a) => a.name.toLowerCase();
    const href = attrs.find((a) => lower(a) === 'href');
    if (!href || href.value === null) return tag;

    const kind = linkKind(href.value);
    if (kind === 'other') return tag;

    let changed = false;
    const cleanHref = cleanTrackingParams(href.value);
    if (cleanHref !== href.value) {
        href.value = cleanHref;
        changed = true;
    }

    // rel: merge every rel attribute into the first one.
    const rels = attrs.filter((a) => lower(a) === 'rel');
    const tokens = [];
    for (const r of rels) {
        for (const t of (r.value ?? '').split(/\s+/)) {
            if (t && !tokens.some((x) => x.toLowerCase() === t.toLowerCase())) tokens.push(t);
        }
    }
    let wantTokens;
    if (kind === 'internal') {
        wantTokens = tokens.filter((t) => t.toLowerCase() !== 'nofollow');
    } else {
        wantTokens = [...tokens];
        for (const t of EXTERNAL_REL) if (!wantTokens.some((x) => x.toLowerCase() === t)) wantTokens.push(t);
    }
    const wantRel = wantTokens.join(' ');
    if (rels.length > 1 || (rels.length === 1 && rels[0].value !== wantRel) || (rels.length === 0 && wantRel)) {
        changed = true;
        const first = rels[0];
        let out = attrs.filter((a) => lower(a) !== 'rel' || a === first);
        if (wantRel) {
            if (first) first.value = wantRel;
            else out.push({ name: 'rel', value: wantRel });
        } else {
            out = out.filter((a) => a !== first);
        }
        attrs.splice(0, attrs.length, ...out);
    }

    // target: external links open in a new tab, exactly one target attribute.
    if (kind === 'external') {
        const targets = attrs.filter((a) => lower(a) === 'target');
        if (targets.length !== 1 || targets[0].value !== '_blank') {
            changed = true;
            const first = targets[0];
            const out = attrs.filter((a) => lower(a) !== 'target' || a === first);
            if (first) first.value = '_blank';
            else out.push({ name: 'target', value: '_blank' });
            attrs.splice(0, attrs.length, ...out);
        }
    }

    return changed ? serialize(attrs) : tag;
}

/** Applies the internal/external link rules to every <a> tag in `html`. */
export function sanitizeSeoLinks(html) {
    if (typeof html !== 'string' || !/<a[\s>/]/i.test(html)) return html;
    return html.replace(A_TAG, (tag, inner) => sanitizeTag(tag, inner));
}
