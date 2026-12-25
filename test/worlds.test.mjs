import test from 'node:test';
import assert from 'node:assert/strict';
import { POOLS } from '../src/realm.js';
import { buildSystems, tokenIndex } from '../src/model.js';
import { PLANETS, PLACES, ZONES, buildWorlds, layoutWorlds, planetIdFor, rankValidators, cleanTopics, splitPools } from '../src/worlds.js';
import { USDC_INJ } from '../src/config.js';

const built = () => buildWorlds(buildSystems(POOLS));

test('every coin is on the map exactly once', () => {
  const { planets } = built();
  assert.equal(new Set(planets.map((p) => p.id)).size, planets.length);
  assert.equal(planets.filter((p) => p.name === 'LUNA').length, 1);
  assert.equal(planets.filter((p) => /USDC/.test(p.name)).length, 1);
  assert.ok(planets.find((p) => p.id === 'luna').pools.length > 20, 'all of its pools hang off the one Moon');
  assert.deepEqual(planets.find((p) => p.id === 'USDC').forms.map((f) => f.symbol), ['USDC.inj', 'USDC.noble', 'USDC.axl']);
  for (const p of planets) assert.ok(p.moon || PLANETS.some((x) => x.name === p.id), p.id + ' has a place in the lists');
});

test('two pools between the same planets share one lane, and a planet has no lane to itself', () => {
  const { lanes } = built();
  assert.equal(new Set(lanes.map((l) => l.id)).size, lanes.length);
  assert.ok(lanes.every((l) => l.from !== l.to));
  assert.ok(lanes.find((l) => l.id === 'USDC luna').pools.length >= 3);
});

test('a look-alike token never joins the real planet', () => {
  assert.equal(planetIdFor(USDC_INJ, 'anything'), 'USDC');
  assert.equal(planetIdFor('terra1fake', 'USDC'), 'key:terra1fake');
  assert.equal(planetIdFor('terra1fake', 'LUNA'), 'key:terra1fake');
  const pools = [{ id: 'x', a: 'Pool abcde', b: null, kind: 'pair', type: 'xyk', pair: 'p', outer: true }];
  const live = { x: [{ key: 'uluna', symbol: 'LUNA', amount: 10 }, { key: 'terra1fake', symbol: 'USDC', amount: 5 }] };
  const systems = buildSystems(pools, live, {});
  const { planets } = buildWorlds(systems, tokenIndex(systems), { LUNA: 0 });
  assert.deepEqual(planets.map((p) => [p.id, p.zone]), [['luna', 'local'], ['key:terra1fake', 'local']]);
  const kept = buildWorlds(systems, tokenIndex(systems));
  assert.deepEqual([kept.planets.map((p) => p.id), kept.lanes, kept.small.map((p) => p.id)], [['luna'], [], ['key:terra1fake']], 'too small to earn a planet, and its lane goes with it');
});

test('no two planets overlap, whatever their size', () => {
  const planets = layoutWorlds(built().planets).filter((p) => !p.moon);
  const at = (p) => [p.r * Math.cos(p.deg * Math.PI / 180), p.y, p.r * Math.sin(p.deg * Math.PI / 180)];
  for (const p of planets) {
    assert.ok(ZONES[p.zone]);
    for (const q of planets) if (p !== q) assert.ok(Math.hypot(...at(p).map((v, i) => v - at(q)[i])) > 2.1, `${p.id} and ${q.id}`);
  }
  assert.equal(new Set(PLACES.map((p) => p.id)).size, 6);
});

test('validators are ranked, with how few hold a third', () => {
  const v = rankValidators([{ stake: 10 }, { stake: 50 }, { stake: 0 }, { stake: 25 }, { stake: 15 }]);
  assert.deepEqual(v.list.map((x) => [x.rank, x.stake]), [[1, 50], [2, 25], [3, 15], [4, 10]]);
  assert.deepEqual([v.total, v.third], [100, 1]);
  assert.equal(rankValidators([30, 30, 20, 20].map((stake) => ({ stake }))).third, 2);
});

test('forum topics keep only what is shown and always link to the forum', () => {
  const t = cleanTopics([{ id: 1, title: ' Old ', posts: 3, category: 6, at: '2026-12-01' }, { id: 2, title: 'New', posts: 1, category: 5, at: '2026-12-02', url: 'https://evil.example' }, { id: 'x', title: 'bad' }, null]);
  assert.deepEqual(t.map((x) => [x.id, x.title, x.replies, x.category, x.url]), [[2, 'New', 0, 'Proposals', 'https://forum.phoenix.money/t/2'], [1, 'Old', 2, 'Ideas', 'https://forum.phoenix.money/t/1']]);
  assert.deepEqual(cleanTopics('nope'), []);
});

test('dust pools are counted, not listed', () => {
  const p = (value, live = true) => ({ live, value, unit: 'USD' });
  assert.deepEqual([splitPools([p(100), p(3), p(null, false)]).shown.length, splitPools([p(100), p(3)]).hidden], [2, 1]);
});

test('every grave can be checked, and its pace follows the calendar', async () => {
  const { GRAVES } = await import('../src/worlds.js');
  const { OUTER } = await import('../src/realm.js');
  assert.equal(GRAVES.filter((g) => g.kind === 'hole').length, 1);
  for (const g of GRAVES) {
    assert.ok(g.stone.length >= 2 && g.about && g.shape, g.id);
    if (g.kind === 'hole') continue; // empty
    if (g.url) assert.match(g.url, /^https:\/\//);
    else assert.ok(OUTER.some((p) => p.venue === g.venue && p.pair), `${g.id} has neither a link nor a pool to point to`);
    if (g.until) assert.ok(g.since < g.until);
  }
});

test('project links are well formed and shown by their real address', async () => {
  const { LINKS, LINKS_OF, linksFor } = await import('../src/links.js');
  for (const [id, l] of Object.entries(LINKS)) {
    assert.match(l.site, /^https:\/\//, id);
    if (l.x) assert.match(l.x, /^\w{1,15}$/, id);
    if (l.telegram) assert.match(l.telegram, /^\w{5,32}$/, id);
    if (l.discord) assert.doesNotMatch(l.discord, /discord\.(gg|com)/, `${id}: invite codes can be taken over`);
  }
  for (const [name, id] of Object.entries(LINKS_OF)) {
    assert.ok(LINKS[id], name);
    for (const x of linksFor(name).list) assert.ok(x.href.toLowerCase().includes(x.text.replace(/^@/, '').toLowerCase()), x.href);
  }
  // Every planet either has links or is known to have none.
  assert.deepEqual(PLANETS.map((p) => p.name).filter((n) => !linksFor(n)), ['WHALE', 'VKR']);
  assert.equal(linksFor('constructor'), null);
});
