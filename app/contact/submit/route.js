/**
 * POST /contact/submit - contact-form leads from the Contact page and the
 * blog post sidebar. Saves the lead in Strapi (Contact Form Submissions),
 * emails it (lib/contactLead.js) and creates a Lead in Zoho CRM (lib/zohoCrm.js).
 * Zoho is best-effort: a Zoho failure is logged and never fails the response.
 * It can be switched off in /admin -> Header & Footer -> "Push Website Leads
 * to Zoho CRM"; leads are then only saved in the CMS (and emailed).
 *
 * Not under /api: in production Nginx sends every /api/* request to Strapi,
 * so a Next.js route there would never be reached.
 *
 * Body (JSON): name (required), email and/or phone (one required), company, message,
 * budget, service, source (page the form was sent from), website (spam trap,
 * must be empty).
 *
 * 200 { success: true }        lead saved and/or emailed
 * 400 { success: false, errors } invalid input
 * 429                           too many submissions from one IP
 * 500 { success: false }       not saved, emailed or sent to Zoho
 */
import { NextResponse } from 'next/server';
import { validateLead, saveLeadToStrapi, sendLeadEmail, isMailConfigured } from '../../../lib/contactLead';
import { pushLeadToZoho, isZohoConfigured, isZohoSyncEnabled } from '../../../lib/zohoCrm';

export const dynamic = 'force-dynamic';

// Per-IP limit (in memory: one PM2 process) so the form can't be used to flood the inbox.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map();

function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) for (const [key, times] of hits) if (now - times[times.length - 1] > WINDOW_MS) hits.delete(key);
  return recent.length > MAX_PER_WINDOW;
}

/** Resolves true only if the lead was created in Zoho CRM; never rejects. */
async function pushToZohoIfEnabled(lead) {
  if (!isZohoConfigured()) {
    console.warn('[contact] ZOHO_CLIENT_ID / ZOHO_CLIENT_SECRET / ZOHO_REFRESH_TOKEN not set; lead not sent to Zoho.');
    return false;
  }
  if (!(await isZohoSyncEnabled())) {
    console.info('[contact] "Push Website Leads to Zoho CRM" is off in /admin; lead not sent to Zoho.');
    return false;
  }
  try {
    const id = await pushLeadToZoho(lead);
    console.info('[contact] lead created in Zoho CRM:', id);
    return true;
  } catch (err) {
    console.error('[contact] could not push lead to Zoho CRM:', err instanceof Error ? err.message : err);
    return false;
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, errors: { form: 'Invalid request.' } }, { status: 400 });
  }

  // Bots fill every field; people never see this one. Pretend it worked.
  if (body?.website) return NextResponse.json({ success: true });

  // Nginx sets X-Real-IP and appends the client address to the END of
  // X-Forwarded-For; earlier entries come from the client and can be faked.
  const ip =
    request.headers.get('x-real-ip') ||
    (request.headers.get('x-forwarded-for') || '').split(',').pop().trim() ||
    'local';
  if (rateLimited(ip)) {
    return NextResponse.json(
      { success: false, errors: { form: 'Too many messages. Please try again in a few minutes.' } },
      { status: 429 }
    );
  }

  const { lead, errors } = validateLead(body);
  if (errors) return NextResponse.json({ success: false, errors }, { status: 400 });

  // Zoho runs alongside the Strapi save and email; it never fails the request.
  const zoho = pushToZohoIfEnabled(lead);

  // Save first, then email; the lead counts as received if any of the three works.
  let saved = false;
  let emailed = false;
  try {
    await saveLeadToStrapi(lead);
    saved = true;
  } catch (err) {
    console.error('[contact] could not save lead to Strapi:', err instanceof Error ? err.message : err);
  }
  if (isMailConfigured()) {
    try {
      await sendLeadEmail(lead);
      emailed = true;
    } catch (err) {
      console.error('[contact] could not send lead email:', err instanceof Error ? err.message : err);
    }
  } else {
    console.warn('[contact] EMAIL_USER / EMAIL_PASS / MAIL_RECEIVER not set; lead not emailed.');
  }

  const inZoho = await zoho;

  if (!saved && !emailed && !inZoho) return NextResponse.json({ success: false }, { status: 500 });
  return NextResponse.json({ success: true });
}
