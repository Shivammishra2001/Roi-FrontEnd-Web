/**
 * GET /llms.txt: a short Markdown summary of ROI Mantra for AI assistants
 * and answer engines (https://llmstxt.org). Content: lib/llms.js.
 */
import { llmsTxt } from '../../lib/llms';

export const dynamic = 'force-static';

export function GET() {
  return new Response(llmsTxt(), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
