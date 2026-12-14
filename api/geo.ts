// Vercel Function: the visitor's country from Vercel's geo header, used as the
// language fallback for 'auto'. Plain Web Request/Response, no dependencies.
// `private` keeps the CDN from caching one visitor's country for everyone.
export function GET(request: Request) {
  return Response.json(
    { country: request.headers.get('x-vercel-ip-country') },
    { headers: { 'Cache-Control': 'private' } },
  )
}
