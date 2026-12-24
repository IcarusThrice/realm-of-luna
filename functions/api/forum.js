// Cloudflare Pages Function at /api/forum: the forum's newest topics, trimmed to what the
// chart shows. The forum does not let other sites read it from a browser, so this asks on
// the page's behalf. It takes no input and keeps answers for five minutes.
export async function onRequestGet() {
  try {
    const res = await fetch('https://forum.phoenix.money/latest.json', { headers: { accept: 'application/json' }, cf: { cacheTtl: 300, cacheEverything: true } });
    if (!res.ok) throw new Error('forum answered ' + res.status);
    const list = (await res.json()).topic_list.topics;
    const topics = list.map((t) => ({ id: t.id, title: t.title, posts: t.posts_count, category: t.category_id, at: t.last_posted_at }));
    return Response.json({ at: Date.now(), topics }, { headers: { 'cache-control': 'public, max-age=300' } });
  } catch (err) {
    return Response.json({ error: 'The forum could not be read' }, { status: 502, headers: { 'cache-control': 'no-store' } });
  }
}
