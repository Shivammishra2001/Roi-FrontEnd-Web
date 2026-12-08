import { answerParagraphs } from "../../../lib/faq";

/**
 * FAQ accordion under a blog post (Strapi Blog Posts -> "faqs").
 * Native <details>/<summary>: keyboard and screen-reader accessible, works
 * without JavaScript, and the answers stay in the HTML for search engines.
 * Expects cleaned FAQs (lib/faq.js cleanFaqs); renders nothing when empty.
 */
const BlogFaqSection = ({ faqs, heading = "Frequently Asked Questions" }) => {
    if (!faqs?.length) return null;

    return (
        <section className="blog-faq-section" aria-labelledby="blog-faq-heading">
            <h2 id="blog-faq-heading" className="blog-faq-heading">{heading}</h2>
            <div className="blog-faq-list">
                {faqs.map((faq, i) => (
                    <details key={i} className="blog-faq-item" {...(i === 0 ? { open: true } : {})}>
                        <summary className="blog-faq-question">
                            <span>{faq.question}</span>
                            <span className="blog-faq-icon" aria-hidden="true" />
                        </summary>
                        <div className="blog-faq-answer">
                            {answerParagraphs(faq.answer).map((p, j) => (
                                <p key={j}>{p}</p>
                            ))}
                        </div>
                    </details>
                ))}
            </div>
        </section>
    );
};

export default BlogFaqSection;
