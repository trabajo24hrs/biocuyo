/**
 * Cloudflare Pages Function — POST /api/submit
 * Security gateway for BioCuyo Exportaciones S.A.S. web forms.
 *
 * Protections:
 * - Strict same-origin check (Origin/Referer)
 * - Payload size limit (10 KB) & strict field validation/truncation
 * - Server-side honeypot trap
 * - Edge IP rate limiting + duplicate-submission window
 * - Cloudflare Turnstile verification (fail-closed)
 * - Dual resilient delivery:
 *     * If RESEND_API_KEY + MAIL_FROM are set: sends email via Resend AND saves to Google Sheets in parallel.
 *     * Otherwise: delegates both Sheets save and email notification to the hardened Google Apps Script.
 * - Optional dev test routing (DEV_TEST_EMAIL):
 *     * When configured and matching the submitted sender email (and different from CONTACT_EMAIL),
 *       routes only that submission to DEV_TEST_EMAIL with a [TEST] prefix without notifying the client.
 */

const MAX_BODY_BYTES = 10_000;
const DEFAULT_RATE_LIMIT_MAX = 5;
const DEFAULT_RATE_LIMIT_WINDOW_SEC = 900; // 15 minutes
const DEDUP_WINDOW_SEC = 60;
const EMAIL_REGEX = /^[^\s@<>()[\]\\,;:\"]+@[^\s@<>()[\]\\,;:\"]+\.[a-zA-Z]{2,}$/;

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders
    }
  });
}

function cleanText(value, maxLen, allowNewlines = false) {
  if (value === null || value === undefined) return '';
  let str = String(value);
  // Strip ASCII control characters (preserve \n when multiline is allowed)
  str = allowNewlines
    ? str.replace(/\r\n/g, '\n').replace(/[\x00-\x09\x0B-\x1F\x7F]/g, '')
    : str.replace(/[\x00-\x1F\x7F]+/g, ' ');
  return str.trim().slice(0, maxLen);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sha256Hex(input) {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function getAllowedHosts(request, env) {
  const reqHost = new URL(request.url).hostname.toLowerCase();
  const hosts = new Set([reqHost]);
  if (env.ALLOWED_ORIGINS) {
    for (const raw of String(env.ALLOWED_ORIGINS).split(',')) {
      const cleaned = raw.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
      if (cleaned) hosts.add(cleaned);
    }
  }
  return hosts;
}

function checkSameOrigin(request, allowedHosts) {
  const origin = request.headers.get('Origin');
  const referer = request.headers.get('Referer');
  const candidate = origin || referer;
  if (!candidate) return false;
  try {
    const host = new URL(candidate).hostname.toLowerCase();
    return allowedHosts.has(host);
  } catch {
    return false;
  }
}

async function checkAndIncrementRateLimit(ip, maxRequests, windowSec) {
  try {
    const cache = caches.default;
    const ipHash = await sha256Hex(`biocuyo-rl:${ip}`);
    const cacheKey = new Request(`https://ratelimit.biocuyo.internal/v1/ip/${ipHash}`);
    const now = Math.floor(Date.now() / 1000);

    let count = 0;
    let resetAt = now + windowSec;

    const existing = await cache.match(cacheKey);
    if (existing) {
      const data = await existing.json().catch(() => null);
      if (data && typeof data.count === 'number' && typeof data.resetAt === 'number' && data.resetAt > now) {
        count = data.count;
        resetAt = data.resetAt;
      }
    }

    if (count >= maxRequests) {
      return { allowed: false, retryAfter: Math.max(1, resetAt - now) };
    }

    const ttl = Math.max(1, resetAt - now);
    const updated = new Response(JSON.stringify({ count: count + 1, resetAt }), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': `public, max-age=${ttl}`
      }
    });
    await cache.put(cacheKey, updated);
    return { allowed: true, retryAfter: 0 };
  } catch (err) {
    console.error('Rate limit cache warning:', err);
    return { allowed: true, retryAfter: 0 };
  }
}

async function isDuplicateSubmission(signature) {
  try {
    const cache = caches.default;
    const hash = await sha256Hex(`biocuyo-dedup:${signature}`);
    const key = new Request(`https://ratelimit.biocuyo.internal/v1/dedup/${hash}`);
    const hit = await cache.match(key);
    return Boolean(hit);
  } catch {
    return false;
  }
}

async function markSubmissionSeen(signature) {
  try {
    const cache = caches.default;
    const hash = await sha256Hex(`biocuyo-dedup:${signature}`);
    const key = new Request(`https://ratelimit.biocuyo.internal/v1/dedup/${hash}`);
    await cache.put(
      key,
      new Response('1', { headers: { 'Cache-Control': `public, max-age=${DEDUP_WINDOW_SEC}` } })
    );
  } catch {
    // Non-fatal
  }
}

async function verifyTurnstile(token, ip, secretKey, allowedHosts) {
  if (!token || typeof token !== 'string' || token.length > 4096) {
    return { ok: false, reason: 'missing_token' };
  }

  const form = new URLSearchParams();
  form.set('secret', secretKey);
  form.set('response', token);
  if (ip && ip !== 'unknown') form.set('remoteip', ip);

  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) return { ok: false, reason: `http_${res.status}` };
    const data = await res.json();
    if (!data || data.success !== true) {
      return { ok: false, reason: (data && data['error-codes'] || []).join(',') || 'invalid_token' };
    }
    if (data.hostname) {
      const host = String(data.hostname).toLowerCase();
      if (!allowedHosts.has(host) && host !== 'example.com') {
        return { ok: false, reason: 'hostname_mismatch' };
      }
    }
    return { ok: true };
  } catch (err) {
    console.error('Turnstile verify error:', err);
    return { ok: false, reason: 'verify_network_error' };
  }
}

function validateAndSanitize(body) {
  if (!body || typeof body !== 'object') {
    return { error: 'invalid_payload' };
  }

  const tipo = cleanText(body.tipo, 20).toLowerCase();
  if (tipo !== 'mensaje' && tipo !== 'cotizacion') {
    return { error: 'invalid_type' };
  }

  const rawLang = cleanText(body.idioma, 5).toUpperCase();
  const idioma = ['ES', 'EN', 'PT'].includes(rawLang) ? rawLang : 'ES';

  const email = cleanText(body.email, 120).toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    return { error: 'invalid_email' };
  }

  if (tipo === 'mensaje') {
    const nombre = cleanText(body.nombre, 120);
    const empresa = cleanText(body.empresa, 120);
    const mensaje = cleanText(body.mensaje, 2000, true);

    if (!nombre || !empresa || !mensaje) {
      return { error: 'missing_required_fields' };
    }

    return {
      data: { tipo, nombre, email, empresa, mensaje, idioma },
      dedupSignature: `mensaje|${email}|${mensaje.slice(0, 200)}`
    };
  }

  // Cotización
  const empresa = cleanText(body.empresa, 120);
  const referente = cleanText(body.referente, 120);
  const telefono = cleanText(body.telefono, 40);
  const producto = cleanText(body.producto, 80);
  const empaque = cleanText(body.empaque, 100);
  const resumen = cleanText(body.resumen, 160);
  const incoterm = cleanText(body.incoterm, 40);
  const puerto = cleanText(body.puerto, 120);
  const temperatura = cleanText(body.temperatura, 40) || '-';
  const humedad = cleanText(body.humedad, 40) || '-';
  const aire = cleanText(body.aire, 40) || '-';

  if (!empresa || !referente || !telefono || !producto || !empaque || !incoterm) {
    return { error: 'missing_required_fields' };
  }

  return {
    data: {
      tipo,
      empresa,
      referente,
      email,
      telefono,
      producto,
      empaque,
      resumen,
      incoterm,
      puerto: puerto || 'Mendoza, Argentina',
      temperatura,
      humedad,
      aire,
      idioma
    },
    dedupSignature: `cotizacion|${email}|${producto}|${empaque}|${incoterm}|${puerto}`
  };
}

function buildEmailContent(data, options = {}) {
  const isQuote = data.tipo === 'cotizacion';
  const isTest = Boolean(options.isTest);
  const baseSubject = isQuote
    ? `Nueva cotización web — ${data.producto} (${data.empresa})`
    : `Mensaje Directo Web — ${data.empresa || data.nombre}`;
  const subject = isTest ? `[TEST] ${baseSubject}` : baseSubject;

  const rows = isQuote
    ? [
        ['Empresa Importadora', data.empresa],
        ['Referente Comercial', data.referente],
        ['Email', data.email],
        ['Teléfono', data.telefono],
        ['Producto', data.producto],
        ['Formato de Empaque', data.empaque],
        ['Resumen de Embarque', data.resumen],
        ['Incoterm', data.incoterm],
        ['Origen / Puerto Destino', data.puerto],
        ['Temperatura en Tránsito', data.temperatura],
        ['Humedad Relativa', data.humedad],
        ['Renovación de Aire', data.aire],
        ['Idioma', data.idioma]
      ]
    : [
        ['Nombre / Cargo', data.nombre],
        ['Email', data.email],
        ['Empresa y País', data.empresa],
        ['Idioma', data.idioma],
        ['Mensaje', data.mensaje]
      ];

  const text = [
    subject,
    '----------------------------------------',
    ...rows.map(([label, val]) => `${label}: ${val}`)
  ].join('\n');

  const htmlRows = rows
    .map(
      ([label, val]) =>
        `<tr><td style="padding:8px 12px;border:1px solid #e2e8f0;font-weight:600;background:#f8fafc;width:220px;vertical-align:top;">${escapeHtml(
          label
        )}</td><td style="padding:8px 12px;border:1px solid #e2e8f0;white-space:pre-wrap;">${escapeHtml(val)}</td></tr>`
    )
    .join('');

  const subtitle = isTest
    ? 'Envío de prueba (DEV_TEST_EMAIL) redirigido únicamente a tu casilla — no fue enviado al cliente.'
    : 'Solicitud recibida desde el sitio web oficial de Bio Cuyo Exportaciones S.A.S.';

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;color:#0f172a;max-width:680px;">
      <h2 style="margin:0 0 12px;color:#065f46;">${escapeHtml(subject)}</h2>
      <p style="margin:0 0 16px;color:#475569;font-size:14px;">${escapeHtml(subtitle)}</p>
      <table style="border-collapse:collapse;width:100%;font-size:14px;">${htmlRows}</table>
    </div>
  `.trim();

  return { subject, text, html };
}

async function sendViaResend(env, contactEmail, data, options = {}) {
  const { subject, text, html } = buildEmailContent(data, options);
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${env.RESEND_API_KEY.trim()}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: env.MAIL_FROM.trim(),
      to: [contactEmail],
      reply_to: data.email,
      subject,
      html,
      text
    }),
    signal: AbortSignal.timeout(10_000)
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Resend HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }
  return true;
}

async function sendToAppsScript(env, data, options) {
  const payload = {
    secret: env.APPS_SCRIPT_SECRET.trim(),
    sendEmail: Boolean(options.sendEmail),
    contactEmail: options.contactEmail || '',
    isTest: Boolean(options.isTest),
    data
  };

  const res = await fetch(env.SHEETS_WEBHOOK_URL.trim(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
    redirect: 'follow',
    signal: AbortSignal.timeout(12_000)
  });

  const raw = await res.text().catch(() => '');
  let parsed = null;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`Apps Script non-JSON response (HTTP ${res.status})`);
  }

  if (!res.ok || !parsed || parsed.ok !== true) {
    throw new Error(`Apps Script rejected: ${parsed?.error || `HTTP ${res.status}`}`);
  }
  return true;
}

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'method_not_allowed' }, 405, { Allow: 'POST' });
  }

  // 1. Strict same-origin check
  const allowedHosts = getAllowedHosts(request, env);
  if (!checkSameOrigin(request, allowedHosts)) {
    return jsonResponse({ ok: false, error: 'forbidden_origin' }, 403);
  }

  // 2. Content-Type & size check
  const contentType = (request.headers.get('Content-Type') || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return jsonResponse({ ok: false, error: 'unsupported_media_type' }, 415);
  }

  const contentLength = Number(request.headers.get('Content-Length') || '0');
  if (contentLength > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, error: 'payload_too_large' }, 413);
  }

  const rawBody = await request.text();
  if (rawBody.length > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, error: 'payload_too_large' }, 413);
  }

  let body;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ ok: false, error: 'invalid_json' }, 400);
  }

  // 3. Server-side honeypot (silently accept so bots do not retry/probe)
  if (typeof body?._honey === 'string' && body._honey.trim() !== '') {
    return jsonResponse({ ok: true }, 200);
  }

  // 4. Edge IP rate limit (runs before external calls so failed loops are throttled too)
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const maxReq = Math.max(1, Number(env.RATE_LIMIT_MAX || DEFAULT_RATE_LIMIT_MAX));
  const windowSec = Math.max(60, Number(env.RATE_LIMIT_WINDOW_SEC || DEFAULT_RATE_LIMIT_WINDOW_SEC));
  const rate = await checkAndIncrementRateLimit(ip, maxReq, windowSec);
  if (!rate.allowed) {
    return jsonResponse(
      { ok: false, error: 'rate_limited', retryAfter: rate.retryAfter },
      429,
      { 'Retry-After': String(rate.retryAfter) }
    );
  }

  // 5. Cloudflare Turnstile verification (fail-closed in production)
  const turnstileSecret = (env.TURNSTILE_SECRET_KEY || '').trim();
  if (turnstileSecret) {
    const verification = await verifyTurnstile(body.turnstileToken, ip, turnstileSecret, allowedHosts);
    if (!verification.ok) {
      console.warn('Turnstile blocked submission:', verification.reason);
      return jsonResponse({ ok: false, error: 'captcha_failed' }, 403);
    }
  } else if (env.ALLOW_UNVERIFIED_DEV !== 'true') {
    console.error('TURNSTILE_SECRET_KEY is not configured in Cloudflare Pages environment variables.');
    return jsonResponse({ ok: false, error: 'server_not_configured' }, 503);
  }

  // 6. Strict schema validation & sanitization
  const validated = validateAndSanitize(body);
  if (validated.error) {
    return jsonResponse({ ok: false, error: validated.error }, 400);
  }

  // 7. Deduplication window (prevents accidental double submissions / replay bursts)
  if (await isDuplicateSubmission(validated.dedupSignature)) {
    return jsonResponse({ ok: true, deduplicated: true }, 200);
  }

  // 8. Resilient delivery (Resend + Sheets in parallel, or Apps Script fallback for both)
  const contactEmail = (env.CONTACT_EMAIL || 'sales@biocuyo.company').trim();
  const devTestEmail = cleanText(env.DEV_TEST_EMAIL, 120).toLowerCase();
  const isDevTest = Boolean(
    devTestEmail &&
    EMAIL_REGEX.test(devTestEmail) &&
    validated.data.email === devTestEmail &&
    devTestEmail !== contactEmail.toLowerCase()
  );
  const recipientEmail = isDevTest ? devTestEmail : contactEmail;

  const hasResend = Boolean((env.RESEND_API_KEY || '').trim() && (env.MAIL_FROM || '').trim());
  const hasSheets = Boolean((env.SHEETS_WEBHOOK_URL || '').trim() && (env.APPS_SCRIPT_SECRET || '').trim());

  if (!hasResend && !hasSheets) {
    console.error('No delivery backend configured (set SHEETS_WEBHOOK_URL + APPS_SCRIPT_SECRET and/or RESEND_API_KEY + MAIL_FROM).');
    return jsonResponse({ ok: false, error: 'delivery_not_configured' }, 503);
  }

  if (isDevTest) {
    console.info('Dev test submission routed to DEV_TEST_EMAIL.');
  }

  let delivered = false;

  if (hasResend) {
    const tasks = [sendViaResend(env, recipientEmail, validated.data, { isTest: isDevTest })];
    // Skip client's Google Sheet during isolated dev test submissions
    if (hasSheets && !isDevTest) {
      tasks.push(sendToAppsScript(env, validated.data, { sendEmail: false }));
    }
    const results = await Promise.allSettled(tasks);
    results.forEach((r, idx) => {
      if (r.status === 'rejected') {
        console.error(`Delivery channel ${idx === 0 ? 'Resend' : 'AppsScript'} failed:`, r.reason);
      }
    });
    delivered = results.some(r => r.status === 'fulfilled');
  } else {
    try {
      await sendToAppsScript(env, validated.data, {
        sendEmail: true,
        contactEmail: recipientEmail,
        isTest: isDevTest
      });
      delivered = true;
    } catch (err) {
      console.error('Apps Script delivery failed:', err);
    }
  }

  if (!delivered) {
    return jsonResponse({ ok: false, error: 'delivery_failed' }, 502);
  }

  await markSubmissionSeen(validated.dedupSignature);
  return jsonResponse({ ok: true }, 200);
}
