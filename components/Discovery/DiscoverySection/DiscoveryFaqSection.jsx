import { answerParagraphs } from "@/lib/faq";
import "@/public/styles/DiscoveryBlocks.css";

/**
 * A page's FAQs (Strapi Pages -> "FAQs") in the Discovery design. Native
 * <details>/<summary>: keyboard and screen-reader accessible, works without
 * JavaScript, and the answers stay in the HTML for search engines (they
 * match the page's FAQPage structured data). Expects cleaned FAQs
 * (lib/faq.js cleanFaqs); renders nothing when there are none.
 */
export default function DiscoveryFaqSection({ faqs, heading = "Frequently Asked Questions" }) {
    if (!faqs?.length) return null;

    return (
        <section className="dpb-section dpb-faq-section" id="faqs" aria-labelledby="dpb-faq-heading">
            <div className="srcn-container">
                <div className="dpb-inner">
                    <div className="discovery-how-label">
                        <span className="arr"><i className="fa fa-long-arrow-right" aria-hidden="true"></i></span>
                        FAQs
                    </div>
                    <h2 id="dpb-faq-heading" className="dpb-heading">{heading}</h2>
                    <div className="dpb-faq-list">
                        {faqs.map((faq, i) => (
                            <details key={i} className="dpb-faq-item" {...(i === 0 ? { open: true } : {})}>
                                <summary className="dpb-faq-question">
                                    <span>{faq.question}</span>
                                    <span className="dpb-faq-icon" aria-hidden="true" />
                                </summary>
                                <div className="dpb-faq-answer">
                                    {answerParagraphs(faq.answer).map((p, j) => (
                                        <p key={j}>{p}</p>
                                    ))}
                                </div>
                            </details>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
