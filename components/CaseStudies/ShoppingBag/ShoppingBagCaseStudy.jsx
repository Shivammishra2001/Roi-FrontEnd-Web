'use client';

// Interactive "shopping bag" case-study design, rendered by
// app/case-studies/[slug] for a Case Study whose Page Design is
// "shopping-bag" (first used for Zivame). Every word, product, image and
// film comes from Strapi (Case Studies → Interactive Shopping Bag); the
// receipt results are the entry's Impact Figures.
// Everything is scoped under .shopbag-cs-page (shoppingBag.css), so it can't
// restyle the site header/footer or other pages.

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Archivo, Inter_Tight, DM_Mono } from 'next/font/google';
import { BLOB, DECO_COIL, DEFS, HERO_COIL, KEY, heroBag } from './art';
import './shoppingBag.css';

// Self-hosted at build time; exposed only on the page wrapper as CSS variables.
const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], display: 'swap', variable: '--zcs-disp' });
const interTight = Inter_Tight({ subsets: ['latin'], display: 'swap', variable: '--zcs-text' });
const dmMono = DM_Mono({ subsets: ['latin'], weight: ['400', '500'], display: 'swap', variable: '--zcs-mono' });

const EXTERNAL_REL = 'nofollow noopener noreferrer';

/** A YouTube / Instagram link -> its embeddable player; anything else opens in a new tab. */
export function filmPlayer(url) {
    const u = typeof url === 'string' ? url.trim() : '';
    const yt = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/i.exec(u);
    if (yt) return { kind: 'yt', site: 'YouTube', src: `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0` };
    const ig = /instagram\.com\/(reel|reels|p|tv)\/([\w-]+)/i.exec(u);
    if (ig) return { kind: 'ig', site: 'Instagram', src: `https://www.instagram.com/${ig[1] === 'reels' ? 'reel' : ig[1]}/${ig[2]}/embed` };
    return { kind: null, site: '', src: '' };
}

const isExternal = (href) => /^https?:\/\//i.test(href || '');

function SmartLink({ href, className, children }) {
    if (!href) return null;
    if (isExternal(href))
        return (
            <a className={className} href={href} target="_blank" rel="noopener noreferrer">
                {children}
            </a>
        );
    return (
        <Link className={className} href={href}>
            {children}
        </Link>
    );
}

/** "ROAS 4X → 11.8X" -> "ROAS 4X → <em>11.8X</em>" (the last figure is highlighted). */
function Tag({ text }) {
    if (!text) return null;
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

/**
 * @param {{ title: string, data: object, wins: {label: string, value: string}[] }} props
 *   data = the flattened "Interactive Shopping Bag" component; wins = Impact Figures.
 */
export default function ShoppingBagCaseStudy({ title, data, wins = [] }) {
    const d = data || {};
    const items = d.items || [];
    const filters = (d.filters || []).filter((f) => f?.key && f?.label);
    const films = (d.films || []).map((f) => ({ ...f, player: filmPlayer(f.videoUrl) }));
    const ticker = (d.ticker || []).filter(Boolean);
    const total = items.length;

    const [got, setGot] = useState(() => new Set(items.map((it, i) => (it.startInBag ? i : -1)).filter((i) => i >= 0)));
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
    const all = total > 0 && n === total;

    // Product flies from its card into the floating bag button.
    const fly = useCallback((i) => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const pic = picRefs.current[i];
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

    const toggle = (i) => {
        const adding = !got.has(i);
        setGot((prev) => {
            const next = new Set(prev);
            if (next.has(i)) next.delete(i);
            else next.add(i);
            return next;
        });
        if (adding) fly(i);
    };

    const pickFilter = (f) => {
        setFilter(f);
        if (shelfRef.current) shelfRef.current.scrollLeft = 0;
    };

    // Film lightbox: the iframe exists only while the dialog is open.
    useEffect(() => {
        const dlg = dialogRef.current;
        if (film && dlg && !dlg.open) dlg.showModal();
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

    const hasContact = d.contactName || d.contactLink || d.contactEmail;

    return (
        <div ref={rootRef} className={`shopbag-cs-page ${archivo.variable} ${interTight.variable} ${dmMono.variable}`}>
            <Svg className="defs" aria-hidden="true" focusable="false" html={`<defs>${DEFS}</defs>`} />

            <header className="hero pad">
                <div className="wrap">
                    <div className="hstage">
                        <h1 className="word hw">
                            <span className="sr-only">{title}. </span>
                            <span aria-hidden="true">{d.heroLine1}</span>
                            <br />
                            <span aria-hidden="true">
                                {d.heroLine2}
                                <span className="slot">
                                    <Svg id="zcs-heroBag" viewBox="0 0 220 230" html={heroBag(d.bagLabel || '')} />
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
                            {d.introKicker}
                            {d.introHeading && <b>{d.introHeading}</b>}
                        </div>
                        <div>
                            {d.introLead && <p className="big">{d.introLead}</p>}
                            {d.introText && <p className="s">{d.introText}</p>}
                            {d.introButtonLabel && total > 0 && (
                                <a className="pill dark" href="#shelf">
                                    {d.introButtonLabel} <i>↓</i>
                                </a>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            {ticker.length > 0 && (
                <div className="tick" aria-hidden="true">
                    <div>
                        {[...ticker, ...ticker].map((t, i) => (
                            <span key={i}>{t}</span>
                        ))}
                    </div>
                </div>
            )}

            {total > 0 && (
                <section className="shelfband pad" id="shelf">
                    <div className="wrap">
                        {d.shelfHeading && (
                            <div className="shead">
                                <h2>{d.shelfHeading}</h2>
                            </div>
                        )}
                        {filters.length > 0 && (
                            <div className="tabs" role="group" aria-label="Filter the shelf">
                                <button type="button" aria-pressed={filter === 'all'} onClick={() => pickFilter('all')}>
                                    {d.allFilterLabel || 'All'}
                                </button>
                                {filters.map(({ key, label }) => (
                                    <button key={key} type="button" aria-pressed={filter === key} onClick={() => pickFilter(key)}>
                                        {label}
                                    </button>
                                ))}
                            </div>
                        )}
                        {d.shelfSwipeHint && (
                            <p className="swipe" aria-hidden="true">
                                {d.shelfSwipeHint}
                            </p>
                        )}
                        <div className="shelf" ref={shelfRef}>
                            {items.map((item, i) => {
                                const on = got.has(i);
                                return (
                                    <button
                                        key={i}
                                        type="button"
                                        className={`item${on ? ' in' : ''}`}
                                        aria-pressed={on}
                                        hidden={!(filter === 'all' || filter === item.filter)}
                                        onClick={() => toggle(i)}
                                    >
                                        <span className="top">
                                            <span className="ex">No. {String(i + 1).padStart(2, '0')}</span>
                                            <Tag text={item.tag} />
                                        </span>
                                        {item.image?.url ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img
                                                ref={(el) => {
                                                    picRefs.current[i] = el;
                                                }}
                                                className="pic cut"
                                                src={item.image.url}
                                                alt={item.image.alt || ''}
                                                width={item.image.width || undefined}
                                                height={item.image.height || undefined}
                                                loading="lazy"
                                                decoding="async"
                                            />
                                        ) : (
                                            <span className="pic" aria-hidden="true" />
                                        )}
                                        <h3>{item.name}</h3>
                                        {item.description && <p>{item.description}</p>}
                                        <span className="add">
                                            <span>{on ? d.inBagLabel || 'In the bag' : d.addLabel || 'Add to bag'}</span>
                                            <i>{on ? '✓' : '+'}</i>
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </section>
            )}

            {films.length > 0 && (
                <section className="exhib pad" id="exhibits">
                    <div className="wrap">
                        <div>
                            {d.filmsHeading && <h2>{d.filmsHeading}</h2>}
                            {d.filmsText && <p className="lead">{d.filmsText}</p>}
                        </div>
                        <div className="frames">
                            {films.map((fm, i) => {
                                const cover = fm.cover?.url ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img className="ph" src={fm.cover.url} alt={fm.cover.alt || fm.title} loading="lazy" decoding="async" width={fm.cover.width || undefined} height={fm.cover.height || undefined} />
                                ) : (
                                    <span className="ph" aria-hidden="true" />
                                );
                                return (
                                    <figure className="frame" key={i}>
                                        {i % 2 === 0 ? (
                                            <svg className="clip" viewBox="0 0 22 56" aria-hidden="true">
                                                <path d="M7 50 V10 a5 5 0 0 1 10 0 V44 a8 8 0 0 1 -16 0 V16" fill="none" stroke="url(#zcs-chrU)" strokeWidth="2.6" strokeLinecap="round" />
                                            </svg>
                                        ) : (
                                            <span className="tape" aria-hidden="true" />
                                        )}
                                        {fm.player.kind ? (
                                            <button type="button" className="vid" data-kind={fm.player.kind} aria-label={`Play the ${fm.title} film`} onClick={() => setFilm(fm)}>
                                                {cover}
                                                <span className="play" aria-hidden="true" />
                                                <span className="len">Play film</span>
                                            </button>
                                        ) : (
                                            <a className="vid" href={fm.videoUrl} target="_blank" rel={EXTERNAL_REL} aria-label={`Watch the ${fm.title} film`}>
                                                {cover}
                                                <span className="play" aria-hidden="true" />
                                                <span className="len">Play film</span>
                                            </a>
                                        )}
                                        <figcaption>
                                            {fm.label && <small>{fm.label}</small>}
                                            <h3>{fm.title}</h3>
                                            {fm.description && <p>{fm.description}</p>}
                                            {fm.videoUrl && (
                                                <a className="watch" href={fm.videoUrl} target="_blank" rel={EXTERNAL_REL}>
                                                    {fm.player.site ? `Watch on ${fm.player.site}` : 'Watch the film'} ↗
                                                </a>
                                            )}
                                        </figcaption>
                                    </figure>
                                );
                            })}
                            {d.filmsNote && <p className="note">{d.filmsNote}</p>}
                        </div>
                    </div>
                </section>
            )}

            {total > 0 && (
                <section className="checkout pad" id="checkout">
                    <div className="wrap">
                        {d.checkoutHeading && <h2>{d.checkoutHeading}</h2>}
                        <p className="sub">{all ? d.checkoutDoneText || d.checkoutText : d.checkoutText}</p>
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
                            {d.receiptLogo && <div className="logo">{d.receiptLogo}</div>}
                            {(d.receiptOrderLine || d.receiptChannels) && (
                                <p className="r-c">
                                    {d.receiptOrderLine}
                                    {d.receiptOrderLine && d.receiptChannels && <br />}
                                    {d.receiptChannels}
                                </p>
                            )}
                            <div className="dash" />
                            <ul>
                                {n ? (
                                    items.map((it, i) =>
                                        got.has(i) ? (
                                            <li key={i}>
                                                <span>1 × {it.receiptLine || it.name}</span>
                                                <span>{it.tag}</span>
                                            </li>
                                        ) : null,
                                    )
                                ) : (
                                    <li className="empty">{d.receiptEmptyText}</li>
                                )}
                            </ul>
                            <div className="dash" />
                            <div className="sum">
                                <div>
                                    <span>{d.receiptItemsLabel || 'Items'}</span>
                                    <b>
                                        {n} / {total}
                                    </b>
                                </div>
                                {/* Always in the HTML (for crawlers); shown once the bag is full. */}
                                {wins.length > 0 && (
                                    <div className="wins">
                                        {wins.map((w, i) => (
                                            <div key={i}>
                                                <span>{w.label}</span>
                                                <b>{w.value}</b>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                <div className="tot">
                                    <span>{d.receiptTotalLabel || 'Total'}</span>
                                    <b>{all ? d.stampText : `${total - n} ${d.receiptRemainingText || ''}`.trim()}</b>
                                </div>
                            </div>
                            <div className="bars" aria-hidden="true" />
                            {d.receiptFooter && (
                                <p className="r-c" style={{ margin: 0 }}>
                                    {d.receiptFooter}
                                </p>
                            )}
                            {d.receiptKeepText && <div className="keep">{d.receiptKeepText}</div>}
                            {d.stampText && (
                                <div className="stamp" aria-hidden={!all}>
                                    {/* one word per line, like a rubber stamp */}
                                    <span>
                                        {d.stampText.split(/\s+/).map((w, i) => (
                                            <span key={i}>
                                                {i > 0 && <br />}
                                                {w}
                                            </span>
                                        ))}
                                    </span>
                                </div>
                            )}
                        </div>
                        <div className="rbtns">
                            <button type="button" className="pill dark" onClick={() => setGot(new Set(items.map((_, i) => i)))}>
                                {d.addAllLabel || 'Add everything'} <i>+</i>
                            </button>
                            <button type="button" className="ghost" onClick={() => setGot(new Set())}>
                                {d.emptyBagLabel || 'Empty bag'}
                            </button>
                        </div>
                    </div>
                </section>
            )}

            <section className="end pad" id="talk">
                <div className="wrap">
                    <div className="row">
                        <div>
                            {d.ctaHeading && <h2>{d.ctaHeading}</h2>}
                            {d.ctaText && <p className="end-lead">{d.ctaText}</p>}
                            {d.ctaButtonLabel && d.ctaButtonLink && (
                                <SmartLink className="pill" href={d.ctaButtonLink}>
                                    {d.ctaButtonLabel} <i>→</i>
                                </SmartLink>
                            )}
                        </div>
                        {hasContact && (
                            <div className="c">
                                {d.contactName && (
                                    <p>
                                        <b>{d.contactName}</b>
                                    </p>
                                )}
                                {d.contactLink && (
                                    <p>
                                        <SmartLink href={d.contactLink}>{d.contactLinkLabel || d.contactLink}</SmartLink>
                                    </p>
                                )}
                                {d.contactEmail && (
                                    <p>
                                        <a href={`mailto:${d.contactEmail}`}>{d.contactEmail}</a>
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                    <div className="sign" ref={endRef}>
                        {d.signWord && (
                            <p className="word" aria-hidden="true">
                                {d.signWord}
                            </p>
                        )}
                        <Svg id="zcs-endBlob" viewBox="0 0 200 160" aria-hidden="true" html={BLOB} />
                    </div>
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
                        <div className={`box ${film.player.kind}`}>
                            <iframe src={film.player.src} title={film.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
                        </div>
                        <div className="bar">
                            <a href={film.videoUrl} target="_blank" rel={EXTERNAL_REL}>
                                Not loading? Watch it on {film.player.site} ↗
                            </a>
                            <button type="button" className="x" onClick={closeFilm}>
                                Close
                            </button>
                        </div>
                    </>
                )}
            </dialog>

            {total > 0 && (
                <a ref={bagRef} className={`bagbtn${bagHidden ? ' is-hidden' : ''}`} href="#checkout" aria-label={`Go to checkout, ${n} of ${total} in the bag`}>
                    <svg viewBox="0 0 40 40" aria-hidden="true">
                        <path d="M14 15 C14 7 26 7 26 15" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
                        <path d="M8 14 H32 L34 34 H6 Z" fill="url(#zcs-pk)" />
                    </svg>
                    <span>
                        {n} / {total}
                    </span>
                    {d.bagButtonLabel && <i>{d.bagButtonLabel}</i>}
                </a>
            )}
        </div>
    );
}
