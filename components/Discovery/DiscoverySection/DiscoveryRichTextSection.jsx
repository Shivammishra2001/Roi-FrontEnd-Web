import { text, filled } from "@/lib/cms";
import { sanitizeSeoLinks } from "@/lib/seoLinks";
import "@/public/styles/DiscoveryBlocks.css";

// Strapi `sections.discovery-rich-text`: free text under an optional small
// heading and heading. Strapi sends `body` as sanitized HTML (allowlisted
// tags, SEO link rules); the link rules run again here as a fallback.
export default function DiscoveryRichTextSection({ eyebrow, heading, body, theme }) {
    const html = typeof body === "string" ? sanitizeSeoLinks(body).trim() : "";
    if (!html && !filled(heading)) return null;

    return (
        <section className={`dpb-section dpb-rich-section${theme === "dark" ? " dpb-dark" : ""}`}>
            <div className="srcn-container">
                <div className="dpb-inner">
                    {filled(eyebrow) && (
                        <div className="discovery-how-label">
                            <span className="arr"><i className="fa fa-long-arrow-right" aria-hidden="true"></i></span>
                            {text(eyebrow)}
                        </div>
                    )}
                    {filled(heading) && <h2 className="dpb-heading">{text(heading)}</h2>}
                    {html && <div className="dpb-rich" dangerouslySetInnerHTML={{ __html: html }} />}
                </div>
            </div>
        </section>
    );
}
