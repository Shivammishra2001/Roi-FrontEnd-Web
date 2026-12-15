"use client";

import WordRevealCta from "@/components/Cta/WordRevealCta";
import { useBuiltInCopy } from "../BuiltInCopy";

const DEFAULTS = {
    title: "Let's map your organic ecosystem.",
    description: "What's working. What's leaking. Which surfaces you're invisible on. And what one content engine, properly built, could do for the next twelve months.",
    buttonLabel: "Start a conversation",
    buttonHref: "/contact",
};

// Strapi `sections.cta-banner` on the Discovery page (and the dynamic pages
// built from its sections, which get no Organic fallback copy).
export default function DiscoverydctaSection(props) {
    const fb = useBuiltInCopy();
    const defaults = fb(true) ? DEFAULTS : { buttonHref: "/contact", buttonLabel: "Start a conversation" };
    return <WordRevealCta {...props} defaults={defaults} />;
}
