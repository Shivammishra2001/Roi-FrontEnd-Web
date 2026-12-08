/**
 * Zoho CRM (India data centre) - pushes website leads into the Leads module.
 * Server only. Used by app/contact/submit/route.js.
 *
 * Env (server-side only, never NEXT_PUBLIC_):
 *   ZOHO_CLIENT_ID       Self Client id from https://api-console.zoho.in
 *   ZOHO_CLIENT_SECRET   its secret
 *   ZOHO_REFRESH_TOKEN   long-lived token with scope ZohoCRM.modules.leads.CREATE
 *   ZOHO_ACCOUNTS_URL / ZOHO_API_URL  optional overrides (default: .in DC)
 *
 * On/off switch: /admin -> Header & Footer -> "Push Website Leads to Zoho CRM"
 * (Strapi field global.pushLeadsToZoho, served as leads.pushToZoho by
 * GET /api/global/full). Read on every submission, so no redeploy is needed.
 */

const ACCOUNTS_URL = (process.env.ZOHO_ACCOUNTS_URL || 'https://accounts.zoho.in').replace(/\/+$/, '');
const API_URL = (process.env.ZOHO_API_URL || 'https://www.zohoapis.in').replace(/\/+$/, '');

const STRAPI_URL = (process.env.STRAPI_URL || 'http://localhost:1338').replace(/\/+$/, '');

/**
 * The admin "Push Website Leads to Zoho CRM" toggle (published value).
 * If Strapi can't be reached the answer is "on" (the field's default): the
 * CMS save will most likely fail too, and Zoho is then the only copy.
 */
export async function isZohoSyncEnabled() {
  try {
    const res = await fetch(`${STRAPI_URL}/api/global/full`, { cache: 'no-store', signal: AbortSignal.timeout(4000) });
    if (!res.ok) throw new Error(`Strapi returned ${res.status}`);
    const body = await res.json();
    return body?.data?.leads?.pushToZoho !== false;
  } catch (err) {
    console.warn('[contact] could not read the Zoho toggle, assuming on:', err instanceof Error ? err.message : err);
    return true;
  }
}

export const isZohoConfigured = () =>
  Boolean(process.env.ZOHO_CLIENT_ID && process.env.ZOHO_CLIENT_SECRET && process.env.ZOHO_REFRESH_TOKEN);

// Access tokens last 1 hour; reuse one per process instead of refreshing on
// every submission (Zoho rate-limits token refreshes).
let cached = { token: null, expiresAt: 0 };

async function getAccessToken() {
  if (cached.token && Date.now() < cached.expiresAt) return cached.token;

  const res = await fetch(`${ACCOUNTS_URL}/oauth/v2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: process.env.ZOHO_REFRESH_TOKEN,
      client_id: process.env.ZOHO_CLIENT_ID,
      client_secret: process.env.ZOHO_CLIENT_SECRET,
    }),
  });
  const data = await res.json().catch(() => ({}));
  // Zoho answers 200 with { error } for bad credentials.
  if (!res.ok || !data.access_token) {
    throw new Error(`Zoho token refresh failed (${res.status}): ${data.error || 'no access_token'}`);
  }
  // Refresh 5 minutes early.
  cached = { token: data.access_token, expiresAt: Date.now() + ((data.expires_in || 3600) - 300) * 1000 };
  return cached.token;
}

/** "Jane van der Berg" -> { first: "Jane", last: "van der Berg" }; "Jane" -> { first: "", last: "Jane" }. */
function splitName(fullName) {
  const parts = (fullName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { first: '', last: 'Website Lead' };
  if (parts.length === 1) return { first: '', last: parts[0] };
  return { first: parts[0], last: parts.slice(1).join(' ') };
}

/** Maps a validated lead (lib/contactLead.js) to a Zoho Lead record. */
export function toZohoLead(lead) {
  const { first, last } = splitName(lead.name);
  const description = [
    lead.message || '(No message)',
    lead.service && `Service: ${lead.service}`,
    lead.budget && `Budget: ${lead.budget}`,
    lead.source && `Source page: ${lead.source}`,
  ]
    .filter(Boolean)
    .join('\n');

  const record = {
    First_Name: first || undefined,
    Last_Name: last.slice(0, 80),
    Email: lead.email || undefined,
    Phone: lead.phone || undefined,
    Company: lead.company || 'Website Inquiry',
    Description: description.slice(0, 32000),
    Lead_Source: 'Website',
  };
  return Object.fromEntries(Object.entries(record).filter(([, v]) => v !== undefined));
}

/** Creates the lead in Zoho CRM; runs workflow rules (incl. Lead Assignment). Throws on failure. */
export async function pushLeadToZoho(lead) {
  const send = async (token) =>
    fetch(`${API_URL}/crm/v6/Leads`, {
      method: 'POST',
      headers: { Authorization: `Zoho-oauthtoken ${token}`, 'Content-Type': 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({ data: [toZohoLead(lead)], trigger: ['workflow'] }),
    });

  let res = await send(await getAccessToken());
  if (res.status === 401) {
    // Token revoked or expired early: refresh once and retry.
    cached = { token: null, expiresAt: 0 };
    res = await send(await getAccessToken());
  }

  const body = await res.json().catch(() => null);
  const result = body?.data?.[0];
  if (!res.ok || result?.status !== 'success') {
    const detail = result ? `${result.code}: ${result.message} ${JSON.stringify(result.details || {})}` : JSON.stringify(body);
    throw new Error(`Zoho returned ${res.status}: ${String(detail).slice(0, 300)}`);
  }
  return result.details?.id;
}
