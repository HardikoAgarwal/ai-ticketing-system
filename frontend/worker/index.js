// Edge entry for the static site (see wrangler.jsonc). It does two things the static assets cannot:
//  1. sends the default *.workers.dev address to the real domain, keeping the path and query, so there is one canonical URL;
//  2. keeps every other address (preview deployments) out of search results.
// Everything else is served straight from the built files in ./dist.

const CANONICAL_HOST = 'helpdeskai.hardikagarwal.in'
// Only this address redirects. Preview URLs (<version>-ai-ticketing-system...workers.dev) keep working so a deploy can be checked first.
const DEFAULT_WORKERS_HOST = 'ai-ticketing-system.hardikagg1874.workers.dev'

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    if (url.hostname === DEFAULT_WORKERS_HOST) {
      url.protocol = 'https:'
      url.hostname = CANONICAL_HOST
      url.port = ''
      // 301 = permanent: search engines move the ranking to the new address and browsers remember it.
      return Response.redirect(url.toString(), 301)
    }

    const response = await env.ASSETS.fetch(request)
    if (url.hostname === CANONICAL_HOST) return response

    const copy = new Response(response.body, response)
    copy.headers.set('X-Robots-Tag', 'noindex, nofollow')
    return copy
  },
}
