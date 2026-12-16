const isDev = process.env.NODE_ENV !== 'production';

// Content-Security-Policy, built from an audit of everything the site loads:
//   - cdnjs.cloudflare.com: Font Awesome 4.7 CSS + its webfonts (app/layout.js)
//   - Google tag (GA4, G-33CXWPBZ6J): script from *.googletagmanager.com,
//     hits to *.google-analytics.com / *.analytics.google.com, and (if Google
//     Signals is on) *.g.doubleclick.net / www.google.com / www.google.co.in.
//   - Strapi media is same-origin (/uploads is proxied by Nginx / the rewrite
//     below); next/font is self-hosted at build time.
//   - frame-src: YouTube (youtube-nocookie) + Instagram embeds for the Zivame
//     case study's film lightbox.
// 'unsafe-inline' in script-src is required: Next.js App Router streams
// inline <script> payloads, plus the inline gtag and Font Awesome loaders.
// Nonces would make every page dynamic and lose ISR caching.
// img-src allows any https: image because blog bodies are CMS-authored HTML
// that may reference external images; images can't execute code.
const csp = [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    "object-src 'none'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://*.googletagmanager.com`,
    "style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com",
    "font-src 'self' data: https://cdnjs.cloudflare.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' blob:",
    [
        "connect-src 'self'",
        'https://*.google-analytics.com',
        'https://analytics.google.com', // GA4 hits the apex too; *. doesn't match it
        'https://*.analytics.google.com',
        'https://*.googletagmanager.com',
        'https://*.g.doubleclick.net',
        'https://www.google.com',
        'https://www.google.co.in',
        ...(isDev ? ['ws:'] : []), // dev server hot reload
    ].join(' '),
    // Brand-film players on /case-studies/zivames-shopping-bag (YouTube
    // privacy-enhanced embed + Instagram reel embed), opened on click only.
    "frame-src 'self' https://www.youtube-nocookie.com https://www.instagram.com",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    // Not in dev: it would try to load http://localhost assets over https.
    ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

const securityHeaders = [
    { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
    { key: 'Content-Security-Policy', value: csp },
    { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
    // Don't advertise the framework (drops "X-Powered-By: Next.js").
    poweredByHeader: false,
    async headers() {
        return [{ source: '/:path*', headers: securityHeaders }];
    },
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'images.unsplash.com',
            },
            {
                protocol: 'https',
                hostname: 'images.squarespace-cdn.com',
            },
        ],
    },
    // Strapi returns media as root-relative /uploads/... URLs. In production
    // Nginx routes /uploads/* straight to Strapi; this rewrite does the same
    // when Next.js is reached directly (local dev, and next/image fetching
    // its own source images server-side).
    async rewrites() {
        const strapiUrl = (process.env.STRAPI_URL || 'http://localhost:1338').replace(/\/$/, '');
        return [
            { source: '/uploads/:path*', destination: `${strapiUrl}/uploads/:path*` },
            // The contact forms post to /api/contact-submissions on the site itself.
            // In production Nginx routes /api to Strapi before Next.js sees it; this
            // does the same when Next.js is reached directly (local dev).
            { source: '/api/:path*', destination: `${strapiUrl}/api/:path*` },
        ];
    },
    // Trailing slashes are removed in proxy.js instead, after the CMS
    // redirects are checked, so /old-post/ goes to /blog/old-post in one
    // redirect rather than two (Next's own slash redirect runs first).
    skipTrailingSlashRedirect: true,
    // Case study URLs that changed in the redesign.
    async redirects() {
        return [
            {
                source: '/case-studies/max-healthcare-digital-growth',
                destination: '/case-studies/cementing-leadership-fostering-growth',
                permanent: true,
            },
            {
                source: '/discovery',
                destination: '/organic-discovery',
                permanent: true,
            },
            // The About page moved from /about to /about-us.
            {
                source: '/about',
                destination: '/about-us',
                permanent: true,
            },
            {
                source: '/about/',
                destination: '/about-us',
                permanent: true,
            },
        ];
    },
};

module.exports = nextConfig;
