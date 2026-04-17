export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { episodeId } = req.query;
  if (!episodeId) return res.status(400).json({ error: 'episodeId required' });

  // Miruro's own working Consumet backend + fallbacks
  const BACKENDS = [
    'https://public-miruro-consumet-api.vercel.app/anime/gogoanime',
    'https://api-anime-rouge.vercel.app/gogoanime',
    'https://consumet-leox-api.vercel.app/anime/gogoanime',
  ];

  for (const base of BACKENDS) {
    try {
      const r = await fetch(`${base}/watch/${encodeURIComponent(episodeId)}`, {
        headers: {
          'User-Agent': 'Mozilla/5.0',
          'Accept': 'application/json',
          'Referer': 'https://miruro.tv/',
          'Origin': 'https://miruro.tv',
        },
        signal: AbortSignal.timeout(9000),
      });
      if (!r.ok) continue;
      const data = await r.json();
      if (!data?.sources?.length) continue;

      // Proxy every m3u8 through our server so browser CORS doesn't block it
      const referer = data.headers?.Referer || 'https://gogoanime.by/';
      const sources = data.sources.map(s => ({
        ...s,
        url: `/api/proxy?url=${encodeURIComponent(s.url)}&referer=${encodeURIComponent(referer)}`,
      }));
      return res.status(200).json({ sources, subtitles: data.subtitles || [] });
    } catch (e) { continue; }
  }

  return res.status(503).json({ error: 'No sources found', sources: [] });
}
