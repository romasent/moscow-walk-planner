const FOOT_ROUTERS = [
  'https://routing.openstreetmap.de/routed-foot/route/v1/foot',
  'https://router.project-osrm.org/route/v1/foot',
];

const COORDS_RE = /^-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?(?:;-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?){1,39}$/;

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const coords = (url.searchParams.get('coords') || '').trim();

  if (!COORDS_RE.test(coords)) {
    return Response.json(
      { error: 'Invalid coords parameter' },
      { status: 400 }
    );
  }

  for (const base of FOOT_ROUTERS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const upstream = await fetch(
        `${base}/${coords}?overview=full&geometries=geojson&steps=false`,
        {
          headers: { 'User-Agent': 'MoscowWalkPlanner/1.0 (+https://moscow-walk-planner.vercel.app)' },
          signal: controller.signal,
        }
      );
      clearTimeout(timer);
      if (!upstream.ok) continue;
      const data = await upstream.json();
      if (!data?.routes?.[0]?.geometry?.coordinates?.length) continue;

      return Response.json(data, {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
        },
      });
    } catch {
      clearTimeout(timer);
    }
  }

  return Response.json(
    { error: 'Upstream walking routers unavailable' },
    { status: 502 }
  );
}
