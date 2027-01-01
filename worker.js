// Sends every visitor to one address (https, no www) and adds security headers.
const HOST = 'clothingbangladesh.com';

const HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  // Cloudflare adds its visitor counter (Web Analytics) to every page. cloudflareinsights.com lets it load.
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' https://static.cloudflareinsights.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "connect-src 'self' https://formspree.io https://cloudflareinsights.com",
    "form-action 'self' https://formspree.io",
    "frame-ancestors 'self'",
    "base-uri 'self'",
    "object-src 'none'",
  ].join('; '),
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const ours = url.hostname === HOST || url.hostname === `www.${HOST}`;

    if (ours && (url.hostname !== HOST || url.protocol !== 'https:')) {
      return Response.redirect(`https://${HOST}${url.pathname}${url.search}`, 301);
    }

    const page = await env.ASSETS.fetch(request);
    // Cloudflare answers /about with a temporary redirect to /about/. Make it permanent.
    const response = new Response(page.body, { status: page.status === 307 ? 301 : page.status, headers: page.headers });
    for (const [name, value] of Object.entries(HEADERS)) response.headers.set(name, value);
    // Preview copies (workers.dev) must stay out of search results.
    if (!ours) response.headers.set('X-Robots-Tag', 'noindex');
    return response;
  },
};
