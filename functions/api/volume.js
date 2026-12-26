// Cloudflare Pages Function at /api/volume: what each Astroport pool on Terra traded in the last
// 24 hours, in dollars, as Astroport's own site reports it. The full answer is over 400 KB and
// other sites may not read it from a browser, so this asks on the page's behalf and passes on
// only { pool address: dollars }. It takes no input and keeps answers for ten minutes.
const SOURCE = 'https://app.astroport.fi/api/trpc/pools.getAll?input=' + encodeURIComponent('{"json":{"chainId":"phoenix-1"}}');
export async function onRequestGet() {
  try {
    const res = await fetch(SOURCE, { headers: { accept: 'application/json' }, cf: { cacheTtl: 600, cacheEverything: true } });
    if (!res.ok) throw new Error('Astroport answered ' + res.status);
    const list = (await res.json()).result.data.json;
    const pools = {};
    for (const p of list) if (p.chainId === 'phoenix-1' && Number.isFinite(p.dayVolumeUsd) && p.dayVolumeUsd >= 0) pools[p.poolAddress] = Math.round(p.dayVolumeUsd * 100) / 100;
    if (!Object.keys(pools).length) throw new Error('no pools in the answer');
    return Response.json({ at: Date.now(), pools }, { headers: { 'cache-control': 'public, max-age=600' } });
  } catch (err) {
    return Response.json({ error: 'Trading volume could not be read' }, { status: 502, headers: { 'cache-control': 'no-store' } });
  }
}
