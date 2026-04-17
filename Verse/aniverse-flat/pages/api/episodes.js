export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const { title } = req.query;
  if (!title) return res.status(400).json({ error: 'title required' });

  const BACKENDS = [
    'https://public-miruro-consumet-api.vercel.app/anime/gogoanime',
    'https://api-anime-rouge.vercel.app/gogoanime',
    'https://consumet-leox-api.vercel.app/anime/gogoanime',
  ];

  const H = {
    'User-Agent': 'Mozilla/5.0',
    'Accept': 'application/json',
    'Referer': 'https://miruro.tv/',
    'Origin': 'https://miruro.tv',
  };

  for (const base of BACKENDS) {
    try {
      // Search for anime
      const sr = await fetch(`${base}/search?keyw=${encodeURIComponent(title)}`, {
        headers: H, signal: AbortSignal.timeout(8000),
      });
      if (!sr.ok) continue;
      const sd = await sr.json();
      const results = sd?.results || sd;
      if (!Array.isArray(results) || !results.length) continue;

      // Best title match
      const match = results.find(r =>
        r.title?.toLowerCase() === title.toLowerCase()
      ) || results.find(r =>
        r.title?.toLowerCase().includes(title.toLowerCase().split(':')[0].trim())
      ) || results[0];

      if (!match?.id) continue;

      // Get episodes
      const ir = await fetch(`${base}/info/${match.id}`, {
        headers: H, signal: AbortSignal.timeout(8000),
      });
      if (!ir.ok) continue;
      const info = await ir.json();
      const eps = info?.episodes;
      if (!eps?.length) continue;

      return res.status(200).json({
        episodes: eps.map(e => ({
          number: e.number,
          title: `Episode ${e.number}`,
          episodeId: e.id,
        })),
        animeId: match.id,
      });
    } catch (e) { continue; }
  }

  return res.status(200).json({ episodes: [], fallback: true });
}
