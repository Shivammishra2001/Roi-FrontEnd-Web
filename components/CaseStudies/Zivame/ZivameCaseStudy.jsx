'use client';

// Interactive case study "Zivame's Shopping Bag" (/case-studies/zivames-shopping-bag),
// ported from the prototype HTML. Everything is scoped under .zivame-cs-page
// (zivame.css), so it can't restyle the site header/footer or other pages.

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Archivo, Inter_Tight, DM_Mono } from 'next/font/google';
import { BLOB, DECO_COIL, DEFS, HERO_BAG, HERO_COIL, KEY } from './art';
import './zivame.css';

// Self-hosted at build time; exposed only on the page wrapper as CSS variables.
const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], display: 'swap', variable: '--zcs-disp' });
const interTight = Inter_Tight({ subsets: ['latin'], display: 'swap', variable: '--zcs-text' });
const dmMono = DM_Mono({ subsets: ['latin'], weight: ['400', '500'], display: 'swap', variable: '--zcs-mono' });

const IMG = '/images/case-studies/zivames-shopping-bag';

const ITEMS = [
    { id: 'app', f: 'ads', name: 'Paid ads', tag: 'ROAS 4X → 11.8X', line: 'Google & Meta, rebuilt. Conversions up 76%, each one 19% cheaper.', r: 'Paid ads, app' },
    { id: 'mkt', f: 'ads', name: 'Marketplace ads', tag: '3.6× revenue', line: 'Myntra & Flipkart went self-funding in 17 months. Ad cost of sale cut by more than half.', r: 'Myntra + Flipkart ads' },
    { id: 'rmk', f: 'ads', name: 'Remarketing', tag: '2× Meta revenue', line: 'Layered audiences called shoppers back for premium sets.', r: 'Remarketing' },
    { id: 'cre', f: 'ads', name: 'Creative testing', tag: '6.7X Meta ROI', line: 'Hooks, creatives and audiences rotated nonstop. ROI held at 5.8–6.7X as spend grew.', r: 'Creative testing' },
    { id: 'cat', f: 'shop', name: 'Cataloguing', tag: '+77% conversion', line: 'Titles, images and attributes tuned to get found. Marketplace conversion up 62–77%.', r: 'Catalogue clean-up' },
    { id: 'bun', f: 'shop', name: 'Bundling', tag: '+6% order value', line: 'Premium sets and bundles for bigger baskets.', r: 'Premium bundles' },
    { id: 'xs', f: 'shop', name: 'Cross-selling', tag: 'Pairs well', line: 'Bra in the cart? Here’s the matching brief.', r: 'Cross-selling' },
    { id: 'sea', f: 'shop', name: 'Sale planning', tag: '2× revenue', line: 'Budgets surged for sales and slimmed after. Revenue nearly doubled on ~40% more spend.', r: 'Sale planning' },
    { id: 'brd', f: 'brand', name: 'Brand campaigns', tag: 'Fit, rethought', line: 'We promoted Zivame’s brand films and got India talking about fit.', r: 'Brand film promotion' },
];
const TOTAL = ITEMS.length;

const FILTERS = [
    { f: 'all', label: 'Everything' },
    { f: 'ads', label: 'Ads' },
    { f: 'shop', label: 'Shop floor' },
    { f: 'brand', label: 'Brand' },
];

const TICKER = ['Google', 'Meta', 'Myntra', 'Flipkart', 'Cataloguing', 'Bundling', 'Cross-selling', 'Brand films', 'Sale seasons', 'Free shipping on growth'];

const WINS = [
    ['Google ROAS', '4X → 11.8X'],
    ['Marketplace revenue', '3.6×'],
    ['Marketplace orders', '+221%'],
    ['Ad cost of sale', '−53 to −56%'],
    ['Conversions', '+76%'],
    ['Cost per conversion', '−19%'],
    ['Meta remarketing ROI', '5.8–6.7X'],
    ['Order value', '+6%'],
];

const FILMS = [
    {
        kind: 'yt',
        title: 'The Museum of Boobs',
        src: 'https://www.youtube-nocookie.com/embed/4ZH4XoZleWQ?autoplay=1&rel=0',
        href: 'https://www.youtube.com/watch?v=4ZH4XoZleWQ',
        img: `${IMG}/museum-of-boobs.jpg`,
        alt: 'Still from The Museum of Boobs: two ceiling lamps on curved walls',
        exhibit: 'Exhibit A',
        text: 'Fit is about shape, not just size. Mushrooms and umbrellas made the point.',
        site: 'YouTube',
    },
    {
        kind: 'ig',
        title: 'Makes Room for Change',
        src: 'https://www.instagram.com/reel/DYoe_IDgXT3/embed',
        href: 'https://www.instagram.com/reel/DYoe_IDgXT3/',
        img: `${IMG}/makes-room-for-change.jpg`,
        alt: 'Cover of the Makes Room for Change film',
        exhibit: 'Exhibit B',
        text: 'Bodies change through the day. Comfort should keep up.',
        site: 'Instagram',
    },
];

const EXTERNAL_REL = 'nofollow noopener noreferrer';

/** "ROAS 4X → 11.8X" -> "ROAS 4X → <em>11.8X</em>" (the last figure is highlighted). */
function Tag({ text }) {
    const m = /([+−-]?[\d.]+[X×%]?)(?!.*\d)/.exec(text);
    const hit = /\d/.test(text);
    return (
        <span className={`tag${hit ? ' hit' : ''}`}>
            {m ? (
                <>
                    {text.slice(0, m.index)}
                    <em>{m[1]}</em>
                    {text.slice(m.index + m[1].length)}
                </>
            ) : (
                text
            )}
        </span>
    );
}

const Svg = ({ html, ...props }) => <svg {...props} dangerouslySetInnerHTML={{ __html: html }} />;

export default function ZivameCaseStudy() {
    const [got, setGot] = useState(() => new Set(['app']));
    const [filter, setFilter] = useState('all');
    const [film, setFilm] = useState(null);
    const [bagHidden, setBagHidden] = useState(false);

    const rootRef = useRef(null);
    const shelfRef = useRef(null);
    const bagRef = useRef(null);
    const picRefs = useRef({});
    const dialogRef = useRef(null);
    const endRef = useRef(null);

    const n = got.size;
    const all = n === TOTAL;

    // Product flies from its card into the floating bag button.
    const fly = useCallback((id) => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const pic = picRefs.current[id];
        const btn = bagRef.current;
        const root = rootRef.current;
        if (!pic || !btn || !root) return;
        const a = pic.getBoundingClientRect();
        const t = btn.getBoundingClientRect();
        const c = pic.cloneNode(true);
        c.classList.add('flyer');
        c.removeAttribute('loading');
        Object.assign(c.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
        root.appendChild(c);
        requestAnimationFrame(() =>
            requestAnimationFrame(() => {
                c.style.transform = `translate(${t.left + 22 - a.left - a.width / 2}px,${t.top + t.height / 2 - a.top - a.height / 2}px) scale(.14) rotate(30deg)`;
                c.style.opacity = '.5';
            }),
        );
        setTimeout(() => {
            c.remove();
            btn.classList.remove('bump');
            void btn.offsetWidth; // restart the animation
            btn.classList.add('bump');
        }, 750);
    }, []);

    const toggle = (id) => {
        const adding = !got.has(id);
        setGot((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
        if (adding) fly(id);
    };

    const pickFilter = (f) => {
        setFilter(f);
        if (shelfRef.current) shelfRef.current.scrollLeft = 0;
    };

    // Film lightbox: the iframe exists only while the dialog is open.
    useEffect(() => {
        const d = dialogRef.current;
        if (film && d && !d.open) d.showModal();
    }, [film]);
    const closeFilm = () => {
        if (dialogRef.current?.open) dialogRef.current.close();
        setFilm(null);
    };

    // Hide the floating bag button once the case study has scrolled past
    // (so it doesn't sit over the site footer).
    useEffect(() => {
        const el = endRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') return;
        const io = new IntersectionObserver(([e]) => setBagHidden(e.isIntersecting || e.boundingClientRect.top < 0));
        io.observe(el);
        return () => io.disconnect();
    }, []);

    return (
        <div ref={rootRef} className={`zivame-cs-page ${archivo.variable} ${interTight.variable} ${dmMono.variable}`}>
            <Svg className="defs" aria-hidden="true" focusable="false" html={`<defs>${DEFS}</defs>`} />

            <header className="hero pad">
                <div className="wrap">
                    <div className="hstage">
                        <h1 className="word hw">
                            <span className="sr-only">Zivame&apos;s Shopping Bag: a ROI Mantra e-commerce growth case study. </span>
                            <span aria-hidden="true">add to</span>
                            <br />
                            <span aria-hidden="true">
                                cart
                                <span className="slot">
                                    <Svg id="zcs-heroBag" viewBox="0 0 220 230" html={HERO_BAG} />
                                </span>
                            </span>
                        </h1>
                        <Svg id="zcs-heroBlob" viewBox="0 0 200 160" aria-hidden="true" html={BLOB} />
                        <Svg id="zcs-heroCoil" viewBox="0 0 200 160" aria-hidden="true" html={HERO_COIL} />
                        <svg id="zcs-heroBall" viewBox="0 0 100 100" aria-hidden="true">
                            <circle cx="50" cy="50" r="44" fill="url(#zcs-yl)" />
                            <circle cx="34" cy="62" r="9" fill="#a8b512" opacity=".5" />
                            <circle cx="62" cy="40" r="6" fill="#a8b512" opacity=".45" />
                            <ellipse cx="34" cy="28" rx="14" ry="8" fill="#fff" opacity=".7" transform="rotate(-30 34 28)" />
                        </svg>
                    </div>
                    <div className="intro">
                        <div className="k">
                            A case study by ROI Mantra<b>What we did for Zivame</b>
                        </div>
                        <div>
                            <p className="big">Zivame came in for ads. It checked out with the whole business.</p>
                            <p className="s">Nine things we put in Zivame&apos;s bag across its app, Myntra and Flipkart. Add them all and check out.</p>
                            <a className="pill dark" href="#shelf">
                                Start shopping <i>↓</i>
                            </a>
                        </div>
                    </div>
                </div>
            </header>

            <div className="tick" aria-hidden="true">
                <div>
                    {[...TICKER, ...TICKER].map((t, i) => (
                        <span key={i}>{t}</span>
                    ))}
                </div>
            </div>

            <section className="shelfband pad" id="shelf">
                <div className="wrap">
                    <div className="shead">
                        <h2>New arrivals</h2>
                    </div>
                    <div className="tabs" role="group" aria-label="Filter the shelf">
                        {FILTERS.map(({ f, label }) => (
                            <button key={f} type="button" aria-pressed={filter === f} onClick={() => pickFilter(f)}>
                                {label}
                            </button>
                        ))}
                    </div>
                    <p className="swipe" aria-hidden="true">
                        Swipe the shelf →
                    </p>
                    <div className="shelf" ref={shelfRef}>
                        {ITEMS.map((item, k) => {
                            const on = got.has(item.id);
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    className={`item${on ? ' in' : ''}`}
                                    aria-pressed={on}
                                    hidden={!(filter === 'all' || filter === item.f)}
                                    onClick={() => toggle(item.id)}
                                >
                                    <span className="top">
                                        <span className="ex">No. {String(k + 1).padStart(2, '0')}</span>
                                        <Tag text={item.tag} />
                                    </span>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        ref={(el) => {
                                            picRefs.current[item.id] = el;
                                        }}
                                        className="pic cut"
                                        src={`${IMG}/${item.id}.webp`}
                                        alt=""
                                        loading="lazy"
                                        decoding="async"
                                    />
                                    <h3>{item.name}</h3>
                                    <p>{item.line}</p>
                                    <span className="add">
                                        <span>{on ? 'In the bag' : 'Add to bag'}</span>
                                        <i>{on ? '✓' : '+'}</i>
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </section>

            <section className="exhib pad" id="exhibits">
                <div className="wrap">
                    <div>
                        <h2>Brand films, hung like exhibits</h2>
                        <p className="lead">Content that you actually want to see, not just scroll past.</p>
                    </div>
                    <div className="frames">
                        {FILMS.map((fm, i) => (
                            <figure className="frame" key={fm.kind}>
                                {i === 0 ? (
                                    <svg className="clip" viewBox="0 0 22 56" aria-hidden="true">
                                        <path d="M7 50 V10 a5 5 0 0 1 10 0 V44 a8 8 0 0 1 -16 0 V16" fill="none" stroke="url(#zcs-chrU)" strokeWidth="2.6" strokeLinecap="round" />
                                    </svg>
                                ) : (
                                    <span className="tape" aria-hidden="true" />
                                )}
                                <button type="button" className="vid" data-kind={fm.kind} aria-label={`Play the ${fm.title} film`} onClick={() => setFilm(fm)}>
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img className="ph" src={fm.img} alt={fm.alt} loading="lazy" decoding="async" width="960" height="720" />
                                    <span className="play" aria-hidden="true" />
                                    <span className="len">Play film</span>
                                </button>
                                <figcaption>
                                    <small>{fm.exhibit}</small>
                                    <h3>{fm.title}</h3>
                                    <p>{fm.text}</p>
                                    <a className="watch" href={fm.href} target="_blank" rel={EXTERNAL_REL}>
                                        Watch on {fm.site} ↗
                                    </a>
                                </figcaption>
                            </figure>
                        ))}
                        <p className="note">Ads work harder when the brand is already in the room.</p>
                    </div>
                </div>
            </section>

            <section className="checkout pad" id="checkout">
                <div className="wrap">
                    <h2>Checkout</h2>
                    <p className="sub">{all ? 'All nine in the bag. Keep this one.' : 'Your receipt prints as the bag fills.'}</p>
                    <svg className="deco hide-s" viewBox="0 0 120 120" style={{ left: '2%', top: 120, width: 120 }} aria-hidden="true">
                        <circle cx="60" cy="60" r="40" fill="none" stroke="url(#zcs-chr)" strokeWidth="14" />
                        <circle cx="60" cy="60" r="40" fill="none" stroke="#fff" strokeWidth="2" opacity=".6" strokeDasharray="40 210" transform="rotate(200 60 60)" />
                    </svg>
                    <Svg className="deco hide-s" viewBox="0 0 200 120" style={{ left: '-2%', top: 300, width: 200, transform: 'rotate(-30deg)' }} aria-hidden="true" html={KEY} />
                    <Svg className="deco" viewBox="0 0 200 160" style={{ right: 0, top: 60, width: 'min(240px,34vw)' }} aria-hidden="true" html={DECO_COIL} />
                    <svg className="deco" viewBox="0 0 100 100" style={{ right: '7%', bottom: 90, width: 'min(130px,22vw)' }} aria-hidden="true">
                        <circle cx="50" cy="50" r="44" fill="url(#zcs-pk)" />
                        <ellipse cx="34" cy="30" rx="15" ry="9" fill="#fff" opacity=".65" transform="rotate(-30 34 30)" />
                    </svg>
                    <svg className="deco hide-s" viewBox="0 0 100 100" style={{ left: '6%', bottom: 80, width: 110 }} aria-hidden="true">
                        <circle cx="50" cy="50" r="44" fill="url(#zcs-yl)" opacity=".92" />
                        <circle cx="60" cy="62" r="10" fill="#a8b512" opacity=".45" />
                        <ellipse cx="34" cy="28" rx="14" ry="8" fill="#fff" opacity=".7" transform="rotate(-30 34 28)" />
                    </svg>

                    <div className={`receipt${all ? ' done' : ''}`} aria-live="polite">
                        <div className="roll" />
                        <div className="logo">zivame</div>
                        <p className="r-c">
                            × ROI Mantra · Order GROW-001
                            <br />
                            App · Myntra · Flipkart
                        </p>
                        <div className="dash" />
                        <ul>
                            {n ? (
                                ITEMS.filter((i) => got.has(i.id)).map((i) => (
                                    <li key={i.id}>
                                        <span>1 × {i.r}</span>
                                        <span>{i.tag}</span>
                                    </li>
                                ))
                            ) : (
                                <li className="empty">Bag’s empty. The shelf is above.</li>
                            )}
                        </ul>
                        <div className="dash" />
                        <div className="sum">
                            <div>
                                <span>Items</span>
                                <b>
                                    {n} / {TOTAL}
                                </b>
                            </div>
                            {/* Always in the HTML (for crawlers); shown once the bag is full. */}
                            <div className="wins">
                                {WINS.map(([label, value]) => (
                                    <div key={label}>
                                        <span>{label}</span>
                                        <b>{value}</b>
                                    </div>
                                ))}
                            </div>
                            <div className="tot">
                                <span>Order total</span>
                                <b>{all ? 'Paid for itself' : `${TOTAL - n} more to go`}</b>
                            </div>
                        </div>
                        <div className="bars" aria-hidden="true" />
                        <p className="r-c" style={{ margin: 0 }}>
                            Location: based in India · roimantra.com
                        </p>
                        <div className="keep">Keep for your records</div>
                        <div className="stamp" aria-hidden={!all}>
                            Paid
                            <br />
                            for
                            <br />
                            itself
                        </div>
                    </div>
                    <div className="rbtns">
                        <button type="button" className="pill dark" onClick={() => setGot(new Set(ITEMS.map((i) => i.id)))}>
                            Add everything <i>+</i>
                        </button>
                        <button type="button" className="ghost" onClick={() => setGot(new Set())}>
                            Empty bag
                        </button>
                    </div>
                </div>
            </section>

            <section className="end pad" id="talk">
                <div className="wrap">
                    <div className="row">
                        <div>
                            <h2>Want this exact order for your brand?</h2>
                            <p className="end-lead">Ads, shelves, baskets and brand, packed in one bag.</p>
                            <Link className="pill" href="/contact">
                                Start your order <i>→</i>
                            </Link>
                        </div>
                        <div className="c">
                            <p>
                                <b>ROI Mantra</b>
                            </p>
                            <p>
                                <Link href="/contact">Talk to us about your brand</Link>
                            </p>
                            <p>
                                <a href="mailto:info@roimantra.com">info@roimantra.com</a>
                            </p>
                        </div>
                    </div>
                    <div className="sign">
                        <p className="word" aria-hidden="true">
                            checkout
                        </p>
                        <Svg id="zcs-endBlob" viewBox="0 0 200 160" aria-hidden="true" html={BLOB} />
                    </div>
                    <p className="source" ref={endRef}>
                        Results from ROI Mantra&apos;s Zivame campaign reports.
                    </p>
                </div>
            </section>

            <dialog
                ref={dialogRef}
                className="player"
                aria-label={film ? `${film.title} film` : 'Brand film'}
                onClose={() => setFilm(null)}
                onClick={(e) => {
                    if (e.target === e.currentTarget) closeFilm();
                }}
            >
                {film && (
                    <>
                        <div className={`box ${film.kind}`}>
                            <iframe
                                src={film.src}
                                title={film.title}
                                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                                allowFullScreen
                            />
                        </div>
                        <div className="bar">
                            <a href={film.href} target="_blank" rel={EXTERNAL_REL}>
                                Not loading? Watch it on {film.site} ↗
                            </a>
                            <button type="button" className="x" onClick={closeFilm}>
                                Close
                            </button>
                        </div>
                    </>
                )}
            </dialog>

            <a ref={bagRef} className={`bagbtn${bagHidden ? ' is-hidden' : ''}`} href="#checkout" aria-label={`Go to checkout, ${n} of ${TOTAL} in the bag`}>
                <svg viewBox="0 0 40 40" aria-hidden="true">
                    <path d="M14 15 C14 7 26 7 26 15" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
                    <path d="M8 14 H32 L34 34 H6 Z" fill="url(#zcs-pk)" />
                </svg>
                <span>
                    {n} / {TOTAL}
                </span>
                <i>Checkout →</i>
            </a>
        </div>
    );
}
