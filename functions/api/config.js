/**
 * Cloudflare Pages Function — GET /api/config
 * Exposes ONLY public client configuration (Turnstile Site Key).
 * Never return secret keys or webhook URLs here.
 */
export async function onRequest(context) {
  if (context.request.method !== 'GET') {
    return new Response(JSON.stringify({ ok: false, error: 'method_not_allowed' }), {
      status: 405,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Allow': 'GET',
        'Cache-Control': 'no-store'
      }
    });
  }

  const turnstileSiteKey = (context.env.TURNSTILE_SITE_KEY || '').trim();

  return new Response(JSON.stringify({ turnstileSiteKey }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}
