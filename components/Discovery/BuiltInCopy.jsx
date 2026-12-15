"use client";

import { createContext, useContext } from "react";

/**
 * The Discovery section components fall back to the Organic Discovery
 * page's built-in copy when a Strapi field is blank. That is right for
 * /organic-discovery (it still renders if Strapi is down) but wrong for the
 * dynamic pages built from the same sections (/ai-discovery,
 * /paid-discovery…): a blank optional field there must stay blank, not show
 * Organic's text. Those pages wrap their sections in
 * <BuiltInCopyProvider value={false}>.
 */
const BuiltInCopyContext = createContext(true);

export function BuiltInCopyProvider({ value, children }) {
    return <BuiltInCopyContext.Provider value={value}>{children}</BuiltInCopyContext.Provider>;
}

/**
 * `fb(fallback)` -> the fallback when built-in copy is on, otherwise an
 * empty value of the same kind ("" / []), so `text(x, fb("..."))` and
 * `list(x, fb([...]))` render only what Strapi holds.
 */
export function useBuiltInCopy() {
    const on = useContext(BuiltInCopyContext);
    return (fallback) => (on ? fallback : Array.isArray(fallback) ? [] : "");
}
