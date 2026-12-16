// SVG artwork for the interactive shopping-bag case-study design, ported
// from the Zivame prototype ("Zivame's Shopping Bag.html"). Gradient/filter ids
// are prefixed `zcs-` so they can't clash with other SVGs on the site; they
// are defined once in <ZivameDefs /> (ZivameCaseStudy.jsx).
// The strings are deterministic, so server and client render the same markup.

const coilPath = (x0, y0, len, turns, r, bend) => {
    let d = '';
    const N = turns * 26;
    for (let i = 0; i <= N; i++) {
        const t = i / N;
        const bx = x0 + len * t;
        const by = y0 - bend * Math.sin(Math.PI * t);
        const th = t * turns * 2 * Math.PI;
        d += (i ? 'L' : 'M') + (bx + r * 0.62 * Math.cos(th)).toFixed(1) + ' ' + (by + r * Math.sin(th)).toFixed(1);
    }
    return d;
};

export const coilArt = (x0, y0, len, turns, r, bend) => {
    const d = coilPath(x0, y0, len, turns, r, bend);
    return `<path d="${d}" fill="none" stroke="#0a3a18" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity=".35" transform="translate(2 4)"/><path d="${d}" fill="none" stroke="url(#zcs-grU)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".45" transform="translate(-1.6 -2.4)"/>`;
};

export const BLOB = `<path d="M34 70 C12 34 64 4 92 30 C116 52 150 30 168 58 C186 88 146 124 116 104 C92 88 74 120 48 104 C30 94 44 84 34 70 Z" fill="url(#zcs-chr)"/><path d="M44 62 C40 40 70 22 88 36" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/><path d="M130 100 C150 104 166 86 160 70" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>`;

export const HERO_COIL = coilArt(20, 96, 160, 9, 24, 34);
export const DECO_COIL = coilArt(20, 90, 160, 8, 22, 30);

export const KEY = `<circle cx="40" cy="60" r="28" fill="url(#zcs-chr)"/><circle cx="40" cy="60" r="10" fill="#fff"/><path d="M66 52 H186 V68 H176 V82 H164 V68 H150 V78 H140 V68 H66 Z" fill="url(#zcs-chr)"/><path d="M70 56 H180" stroke="#fff" stroke-width="2" opacity=".7"/>`;

const escapeXml = (v) => String(v).replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "\"": "&quot;", "'": "&apos;" })[c]);

/** The pink shopping bag; `label` is printed on its tag (squeezed to fit when long). */
export const heroBag = (label = "") => `<defs><linearGradient id="zcs-bF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f9d3e1"/><stop offset=".45" stop-color="#ec93b5"/><stop offset="1" stop-color="#c24f7c"/></linearGradient><linearGradient id="zcs-bS" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8456f"/><stop offset=".5" stop-color="#d0628c"/><stop offset="1" stop-color="#a23a63"/></linearGradient><linearGradient id="zcs-bG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="zcs-rope" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a2a2e"/><stop offset=".5" stop-color="#5b5b62"/><stop offset="1" stop-color="#1a1a1d"/></linearGradient></defs><ellipse cx="112" cy="218" rx="84" ry="9" fill="#3a1a26" opacity=".25" filter="url(#zcs-bl)"/><path d="M102 66 C100 18 158 16 156 64" fill="none" stroke="#1a1a1d" stroke-width="4.5" stroke-linecap="round" opacity=".75"/><path d="M36 70 L150 62 L186 72 L72 79 Z" fill="#7d2648"/><path d="M150 62 L186 72 L190 202 L158 212 Z" fill="url(#zcs-bS)"/><path d="M168 67 L174 207" stroke="#8e2f55" stroke-width="1.2" opacity=".7"/><path d="M150 62 L168 67 L186 72" fill="none" stroke="#f4b3cb" stroke-width="1" opacity=".6"/><path d="M36 70 L150 62 L158 212 L32 216 Z" fill="url(#zcs-bF)"/><path d="M36 70 L150 62 L151 76 L36 84 Z" fill="#fff" opacity=".28"/><path d="M36 84 L151 76" stroke="#b8456f" stroke-width="1" opacity=".5"/><path d="M36 70 L150 62 L156 160 L34 200 Z" fill="url(#zcs-bG)"/><path d="M66 78 C62 22 120 18 118 72" fill="none" stroke="url(#zcs-rope)" stroke-width="5" stroke-linecap="round"/><path d="M70 70 C68 32 112 26 113 62" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".35"/><circle cx="66" cy="78" r="4.5" fill="url(#zcs-chr)" stroke="#8d8d94" stroke-width=".8"/><circle cx="118" cy="74" r="4.5" fill="url(#zcs-chr)" stroke="#8d8d94" stroke-width=".8"/><g transform="translate(94 142) rotate(-2.5)"><rect x="-38" y="-20" width="76" height="40" rx="3" fill="#fffaf6"/><text x="0" y="5" text-anchor="middle" style="font-family:var(--zcs-disp)" font-stretch="125%" font-weight="800" font-size="15" letter-spacing="-.5" fill="#141414"${label.length > 8 ? ' textLength="68" lengthAdjust="spacingAndGlyphs"' : ''}>${escapeXml(label)}</text></g>`;

/** Shared gradients and the soft-shadow filter, referenced by url(#zcs-…). */
export const DEFS = `<linearGradient id="zcs-chr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".22" stop-color="#b8b8be"/><stop offset=".42" stop-color="#f6f6f8"/><stop offset=".6" stop-color="#5f5f66"/><stop offset=".8" stop-color="#dcdce1"/><stop offset="1" stop-color="#85858c"/></linearGradient><linearGradient id="zcs-chrU" gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="40" y2="150"><stop offset="0" stop-color="#ffffff"/><stop offset=".25" stop-color="#a9a9b0"/><stop offset=".45" stop-color="#f7f7f9"/><stop offset=".62" stop-color="#5a5a61"/><stop offset=".82" stop-color="#e2e2e6"/><stop offset="1" stop-color="#7d7d84"/></linearGradient><radialGradient id="zcs-pk" cx=".32" cy=".28" r=".85"><stop offset="0" stop-color="#fff3f7"/><stop offset=".3" stop-color="#f7bfd3"/><stop offset=".72" stop-color="#e1789f"/><stop offset="1" stop-color="#a93d67"/></radialGradient><linearGradient id="zcs-grU" gradientUnits="userSpaceOnUse" x1="0" y1="30" x2="20" y2="140"><stop offset="0" stop-color="#9df0b2"/><stop offset=".45" stop-color="#20a24b"/><stop offset="1" stop-color="#0a4a20"/></linearGradient><radialGradient id="zcs-yl" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="#fdffe8"/><stop offset=".35" stop-color="#eef77a"/><stop offset=".8" stop-color="#bccb1c"/><stop offset="1" stop-color="#8f9a0d"/></radialGradient><filter id="zcs-bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>`;
