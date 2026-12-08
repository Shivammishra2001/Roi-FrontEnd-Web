import { notFound } from 'next/navigation';
import { getBlogPost, getBlogDetailSettings } from "../../../lib/strapi";
import { cleanFaqs, faqPageJsonLd, jsonLdString } from "../../../lib/faq";
import "@/public/styles/Blog.css";

import BlogDetailHeroSection from "../BlogDetail/BlogDetailHeroSection";
import BlogIntroSection from "../BlogDetail/BlogIntroSection";
import BlogRelatedSection from "../BlogDetail/BlogRelatedSection";
import BlogNumberSection from "../BlogDetail/BlogNumberSection";

// Cached (ISR): no slugs are built ahead; each is rendered on its first
// visit, then re-built at most hourly, and right away when Strapi content
// is saved or published (app/revalidate/route.js).
export const revalidate = 3600;

const SITE_URL = (process.env.SITE_URL || 'https://www.roimantra.com').replace(/\/+$/, '');

export function generateStaticParams() {
    return [];
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const [detail, settings] = await Promise.all([getBlogPost(slug), getBlogDetailSettings()]);
  if (!detail) return { title: settings.notFoundTitle };

  const { post } = detail;
  return {
    title: post.seo?.metaTitle || `${post.title}${settings.metaTitleSuffix || ''}`,
    description: post.seo?.metaDescription || post.excerpt || post.content?.replace(/<[^>]*>?/gm, '').slice(0, 160),
    ...(post.seo?.keywords?.trim() ? { keywords: post.seo.keywords.trim() } : {}),
  };
}

export default async function BlogDetailPage({ params }) {
  const { slug } = await params;
  const [detail, settings] = await Promise.all([getBlogPost(slug), getBlogDetailSettings()]);

  if (!detail) return notFound();

  const { post: currentBlog, related: relatedBlogs } = detail;
  // FAQs (Strapi "faqs"): accordion under the article + FAQPage structured data.
  const faqs = cleanFaqs(currentBlog.faqs);
  const faqJsonLd = faqPageJsonLd(faqs, `${SITE_URL}/blog/${encodeURIComponent(slug)}`);

  return (
    <main className="case-study-detail-page-wrapper">
      {faqJsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(faqJsonLd) }} />
      )}
      <BlogDetailHeroSection currentBlog={currentBlog} backgroundVideo={settings.backgroundVideo} />
      <BlogIntroSection currentBlog={currentBlog} dateLabel={settings.dateLabel} categoryLabel={settings.categoryLabel} faqs={faqs} />
      <BlogRelatedSection
        relatedBlogs={relatedBlogs}
        kicker={settings.relatedKicker}
        title={settings.relatedTitle}
        buttonLabel={settings.relatedButtonLabel}
      />
      {settings.cta && <BlogNumberSection {...settings.cta} />}
    </main>
  );
}
