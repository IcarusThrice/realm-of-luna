// One planet per coin. Turns the pools the chart reads into planets, the lanes between them,
// and a fixed place for each on the map. Pure functions and curated lists: no DOM, no network.
import { KNOWN_ASSETS } from './config.js';
import { symbolForKey } from './logos.js';
import { PLATE_RADIUS } from './model.js';

// The four quarters of the plate, by what kind of coin lives there.
export const ZONES = {
  staked: { name: 'Staked LUNA', color: '#e0975a', from: 0, span: 90 },
  money: { name: 'Dollars and euros', color: '#5fb5a6', from: 90, span: 90 },
  big: { name: 'Coins from other chains', color: '#8f9be0', from: 180, span: 90 },
  local: { name: 'Terra projects', color: '#c98fd0', from: 270, span: 90 },
};

// Each planet and the versions of its coin it gathers, main version first. A coin that
// reached Terra by two bridges, or that has a staked form, is still one planet.
// The order here is the order around the zone, so planets never move between visits.
export const PLANETS = [
  { name: 'bLUNA', zone: 'staked', symbols: ['bLUNA'] },
  { name: 'ampLUNA', zone: 'staked', symbols: ['ampLUNA'] },
  { name: 'stLUNA', zone: 'staked', symbols: ['stLUNA'] },
  { name: 'arbLUNA', zone: 'staked', symbols: ['arbLUNA'] },
  { name: 'LunaX', zone: 'staked', symbols: ['LunaX'] },
  { name: 'USDT', zone: 'money', symbols: ['USDT', 'USDT.axl'], about: "Tether's US dollar stablecoin." },
  { name: 'USDC', zone: 'money', symbols: ['USDC.inj', 'USDC.noble', 'USDC.axl', 'USDC.creda.a'], about: "Circle's US dollar stablecoin. It reached Terra by three different roads, so there are several versions." },
  { name: 'EURe', zone: 'money', symbols: ['EURe'] },
  { name: 'SOLID', zone: 'money', symbols: ['SOLID'] },
  { name: 'wBTC', zone: 'big', symbols: ['wBTC.atom', 'wBTC.axl', 'wBTC.osmo', 'wBTC.creda.a'], about: 'Bitcoin, wrapped so it can live on Terra.' },
  { name: 'PAXG', zone: 'big', symbols: ['PAXG'] },
  { name: 'ATOM', zone: 'big', symbols: ['ATOM', 'dATOM', 'stATOM'], about: 'The native coin of the Cosmos Hub, with two staked versions.' },
  { name: 'INJ', zone: 'big', symbols: ['INJ'] },
  { name: 'ETH', zone: 'big', symbols: ['wstETH', 'wETH.axl', 'wETH.wh'], about: 'Ether from Ethereum, in a staked and a plain version.' },
  { name: 'DGN', zone: 'big', symbols: ['DGN'] },
  { name: 'WHALE', zone: 'big', symbols: ['WHALE', 'ampWHALE', 'boneWHALE'], about: 'The token of White Whale, with two staked versions. Its contracts still run the SkeletonSwap pools.' },
  { name: 'ASTRO', zone: 'local', symbols: ['ASTRO', 'ASTRO.terra', 'ASTRO.cw20', 'xASTRO', 'xASTRO.ntrn'], about: 'The token of Astroport, the exchange most of these pools run on. Its versions trade at very different prices, so check which one you hold.' },
  { name: 'DEEPSTATE', zone: 'local', symbols: ['DEEPSTATE'] },
  { name: 'CAPA', zone: 'local', symbols: ['CAPA', 'ampCAPA'], about: 'The governance token of Capapult, the protocol behind SOLID.' },
  { name: 'FUEL', zone: 'local', symbols: ['FUEL'] },
  { name: 'ROAR', zone: 'local', symbols: ['ROAR', 'ampROAR'], about: 'The token of Lion DAO, a community group on Terra.' },
  { name: 'VKR', zone: 'local', symbols: ['VKR'] },
  { name: 'PAWS', zone: 'local', symbols: ['PAWS'] },
];

// Planets that are places, not coins. They ride the outer orbit.
const icon = (ground, art) => 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><circle cx="128" cy="128" r="128" fill="${ground}"/><g fill="none" stroke="#fff6df" stroke-width="13" stroke-linejoin="round" stroke-linecap="round">${art}</g></svg>`);
export const PLACE_ORBIT = PLATE_RADIUS + 5.8;
export const PLACES = [
  { id: 'forum', name: 'Forum', color: '#b4552f', size: 1.35, deg: 100, y: 1.8, note: 'Props and ideas', logo: icon('#b4552f', '<path d="M62 78h132v78h-70l-32 30v-30H62z"/><path d="M90 106h76M90 130h48"/>') },
  { id: 'validators', name: 'Validators', color: '#3d6ea8', size: 1.35, deg: 28, y: 1.2, note: 'Who runs the chain', logo: icon('#3d6ea8', '<path d="M128 52l62 24v48c0 40-28 66-62 80-34-14-62-40-62-80V76z"/><path d="M100 126l20 20 38-40"/>') },
  { id: 'exchanges', name: 'Exchanges', color: '#2f7d6b', size: 1.15, deg: 316, y: 2.1, note: 'Where coins trade', logo: icon('#2f7d6b', '<path d="M68 104h112l-30-30M188 152H76l30 30"/>') },
  { id: 'apps', name: 'Apps', color: '#6a55b0', size: 1.15, deg: 244, y: 1.4, note: 'What you can use', logo: icon('#6a55b0', '<path d="M72 72h44v44H72zM140 72h44v44h-44zM72 140h44v44H72zM140 140h44v44h-44z"/>') },
  { id: 'nfts', name: 'NFTs', color: '#a8427a', size: 1.05, deg: 172, y: 2.3, note: 'Art and collectibles', logo: icon('#a8427a', '<path d="M64 72h128v112H64z"/><path d="M80 164l34-40 24 26 16-16 22 30"/><circle cx="154" cy="102" r="9"/>') },
  // Off on its own, beyond the dust belt.
  { id: 'hypnos', name: 'Hypnos', color: '#3a4160', size: 1.05, deg: 136, r: PLATE_RADIUS + 23, y: -0.6, note: 'The Graveyard', logo: icon('#2a3150', '<path d="M150 62a68 68 0 1 0 44 98 56 56 0 0 1-44-98z"/><path d="M168 60h30l-30 34h30"/>') },
];

const planetBySymbol = new Map(PLANETS.flatMap((p) => p.symbols.map((s) => [s, p])));

// The name this project gives a token. A token read from the chain is named by its key only:
// anyone can mint a token and call it USDC. With no key, the name came from our own list.
// boneLUNA is the older name of bLUNA, so the two are one coin.
const ownName = (key, symbol) => {
  const name = key ? (KNOWN_ASSETS[key] && KNOWN_ASSETS[key].symbol) || symbolForKey(key) || null : symbol;
  return name === 'boneLUNA' ? 'bLUNA' : name;
};

// Which planet a token belongs to: 'luna' for the Moon, a planet's name, or 'key:...' for a
// token this project has not named, which gets a planet of its own among the projects.
export function planetIdFor(key, symbol) {
  const own = ownName(key, symbol);
  if (own === 'LUNA') return 'luna';
  const p = own && planetBySymbol.get(own);
  if (p) return p.name;
  return key ? 'key:' + key : own ? 'name:' + own : null;
}

// Every planet, its versions, its pools, and the lanes that join planets.
//   systems  from buildSystems()      tokens  from tokenIndex()
// Returns { planets, lanes, small }. A planet has: id, name, zone, moon, about, forms (one per
// version seen: symbol, key, token), pools (deepest first), value (what it holds across
// pools), live. A lane joins two different planets once, however many pools they share.
// A token this project has not named needs `floor` held in pools to earn a planet (the figure
// is in dollars, or LUNA when no dollar price is known). `small` lists the ones left off, biggest first.
export const PLANET_FLOOR = { USD: 500, LUNA: 20000 };
export function buildWorlds(systems, tokens = {}, floor = PLANET_FLOOR) {
  const planets = new Map();
  const ensure = (id, symbol) => {
    if (!planets.has(id)) {
      const own = PLANETS.find((p) => p.name === id);
      planets.set(id, { id, name: id === 'luna' ? 'LUNA' : own ? own.name : symbol, zone: own ? own.zone : 'local', moon: id === 'luna', about: (own && own.about) || '', forms: [], pools: [], value: 0, live: false });
    }
    return planets.get(id);
  };
  ensure('luna', 'LUNA');
  const lanes = new Map();
  for (const s of systems) {
    const ends = [];
    for (const [i, sym] of [s.a, s.b].entries()) {
      const key = (s.keys && s.keys[i]) || null;
      if (!sym || (!key && /^(Pool |Unread)/.test(sym))) continue; // nothing is known about it yet
      const id = planetIdFor(key, sym);
      if (!id) continue;
      const name = ownName(key, sym) || sym;
      const p = ensure(id, name);
      ends.push(id);
      let f = p.forms.find((x) => (key && x.key ? x.key === key : x.symbol === name));
      if (!f) { f = { symbol: name, key: null, token: null }; p.forms.push(f); }
      if (key) { f.key = key; f.token = tokens[key] || null; }
      if (!p.pools.includes(s)) p.pools.push(s);
    }
    if (ends.length === 2 && ends[0] !== ends[1]) {
      const id = ends.slice().sort().join(' ');
      const lane = lanes.get(id) || { id, from: ends[0], to: ends[1], value: 0, live: false, pools: [] };
      lane.pools.push(s.id);
      if (s.live) { lane.live = true; lane.value += s.value; }
      lanes.set(id, lane);
    }
  }
  for (const p of planets.values()) {
    const own = PLANETS.find((x) => x.name === p.id);
    const rank = (f) => { const i = own ? own.symbols.indexOf(f.symbol) : 0; return i < 0 ? 99 : i; };
    p.forms.sort((a, b) => rank(a) - rank(b));
    p.pools.sort((a, b) => (b.value || 0) - (a.value || 0));
    for (const f of p.forms) if (f.token) { p.value += f.token.pooled ?? f.token.value; if (f.token.price != null) p.live = true; }
  }
  const unit = (systems.find((s) => s.live) || { unit: 'USD' }).unit;
  const all = Array.from(planets.values());
  const kept = all.filter((p) => !/^(key|name):/.test(p.id) || p.value >= floor[unit]);
  const ids = new Set(kept.map((p) => p.id));
  return { planets: kept, small: all.filter((p) => !ids.has(p.id)).sort((a, b) => b.value - a.value), lanes: Array.from(lanes.values()).filter((l) => ids.has(l.from) && ids.has(l.to)) };
}

// Put every planet in its zone. Positions depend only on the lists above, never on live
// numbers, so the map looks the same each visit. Size follows value held in pools.
const RINGS = [6.8, 12.6, 9.7];
const FIRST_RING = { staked: 2, money: 1, big: 2, local: 1 }; // the combination that keeps planets furthest apart
const LIFT = [0.5, 1.5, 0.95, 1.9, 0.7];
export function layoutWorlds(planets) {
  const order = (p) => { const i = PLANETS.findIndex((x) => x.name === p.id); return i < 0 ? 999 : i; };
  const top = Math.max(0, ...planets.filter((p) => !p.moon).map((p) => p.value));
  for (const [zone, z] of Object.entries(ZONES)) {
    const list = planets.filter((p) => !p.moon && p.zone === zone).sort((a, b) => order(a) - order(b) || (a.id < b.id ? -1 : 1));
    list.forEach((p, i) => {
      p.deg = z.from + z.span * (i + 0.5) / list.length;
      p.r = RINGS[(i + FIRST_RING[zone]) % RINGS.length];
      p.y = 1.3 + LIFT[i % LIFT.length];
      p.size = 0.55 + (top > 0 && p.value > 0 ? 0.9 * Math.pow(p.value / top, 0.3) : 0);
    });
  }
  return planets;
}

// Who sleeps in Hypnos, the graveyard. Only confirmed events, each with a page that shows it.
// `since` and `until` pace the scenery by the real calendar; without `until` it is over.
export const GRAVES = [
  { id: 'axelar', name: 'Axelar\u2019s bridge', kind: 'wormhole', closing: 'axelar', stone: ['AXELAR', 'Bridge to Terra', 'until 14 January 2027'], since: Date.UTC(2026, 11, 3), until: Date.UTC(2027, 0, 14),
    shape: 'A wormhole. It is a little smaller every day, and it shuts on the deadline.', about: 'Axelar voted to end its links to 23 chains, Terra among them.', url: 'https://www.axelar.network/blog/discontinuing-23-chain-integrations' },
  { id: 'noble', name: 'Noble\u2019s USDC', kind: 'ice', closing: 'noble', stone: ['NOBLE USDC', 'Circle pauses it', '12 January 2027'], since: Date.UTC(2026, 8, 10), until: Date.UTC(2027, 0, 12),
    shape: 'A planet icing over. By the pause date it will be frozen solid.', about: 'Circle is ending USDC on Noble. Cosmos is moving to the USDC issued on Injective.', url: 'https://www.circle.com/blog/circle-is-discontinuing-support-for-usdc-and-cctp-v1-on-noble' },
  { id: 'stride', name: 'Stride', kind: 'dwarf', closing: 'stride', stone: ['STRIDE', 'Staking closed', '12 October 2026'],
    shape: 'A white dwarf: the small, calm star a giant leaves when it lets go of its outer layers.', about: 'Stride wound itself down on purpose, in good order, while it still had the means to.', url: 'https://app.stride.zone/?chain=LUNA' },
  { id: 'phoenix', name: 'Phoenix DEX', kind: 'pulsar', venue: 'Phoenix', stone: ['PHOENIX', 'The lights are off', 'The pools are not'],
    shape: 'A neutron star: tiny, dense, and still spinning.', about: 'Its site has closed, but its pools are still on the chain.' },
  { id: 'ura', name: 'Ura', kind: 'pulsar', venue: 'Ura', stone: ['URA', 'Site closed', 'Still spinning'],
    shape: 'A neutron star, smaller than Phoenix and spinning faster.', about: 'Its site has closed, but its pools are still on the chain.' },
  { id: 'tartarus', name: 'Tartarus', kind: 'hole', stone: ['TARTARUS', 'Reserved', 'May it stay empty'],
    shape: 'A black hole. Fly too close and it swallows the ship.', about: 'This spot is kept for a protocol lost to a confirmed hack. Nobody is in it.' },
];

// Pools too small to be worth a row are counted, not listed.
export function splitPools(pools, floor = 25) {
  const shown = pools.filter((s) => !(s.live && s.unit === 'USD' && s.value < floor));
  return { shown, hidden: pools.length - shown.length };
}

// Validators, biggest first, with how few of them hold a third of the stake: the share that
// could halt the chain by going offline together.
export function rankValidators(rows) {
  const list = rows.filter((v) => v.stake > 0).sort((a, b) => b.stake - a.stake);
  const total = list.reduce((t, v) => t + v.stake, 0);
  let run = 0, third = 0;
  list.forEach((v, i) => { v.rank = i + 1; v.share = v.stake / total; if (run <= total / 3) { run += v.stake; third = i + 1; } });
  return { list, total, third };
}

// A clean forum topic: only the fields used, linked only to our forum, never used as markup.
export const FORUM = 'https://forum.phoenix.money';
const CATEGORIES = { 4: 'General', 5: 'Proposals', 6: 'Ideas', 7: 'Announcements', 8: 'Validators' };
export function cleanTopics(topics) {
  return (Array.isArray(topics) ? topics : [])
    .filter((t) => t && Number.isInteger(t.id) && typeof t.title === 'string')
    .map((t) => ({ id: t.id, title: t.title.trim(), replies: Math.max(0, (Number(t.posts) || 1) - 1), category: CATEGORIES[t.category] || 'General', at: Date.parse(t.at) || 0, url: `${FORUM}/t/${t.id}` }))
    .sort((a, b) => b.at - a.at);
}

// Apps, exchanges and marketplaces. Every link here was opened on this date.
export const CHECKED = '24 December 2026';
export const APPS = [
  { name: 'Eris Protocol', url: 'https://www.erisprotocol.com/terra/amplifier/LUNA', about: 'Turns LUNA into ampLUNA and arbLUNA, and runs the Liquidity Alliance.' },
  { name: 'Solid', url: 'https://app.solidcapa.com', about: 'Borrow the SOLID dollar against coins you deposit. From Capapult.' },
  { name: 'Creda', url: 'https://creda.finance', about: 'A money market: lend coins, or borrow against them.' },
  { name: 'Votion', url: 'https://votion.money/liquidity-alliance', about: 'Casts your Liquidity Alliance votes for you. From Eris.' },
  { name: 'BackBone Labs', url: 'https://app.backbonelabs.io/liquid-staking/gravedigger/phoenix-1', about: 'Turns LUNA into bLUNA, and back again.' },
  { name: 'Openfields', url: 'https://openfields.app', about: 'Ten small Terra apps in one place, for swapping, staking, voting and checking your wallet. Some features are closed to US visitors.' },
  { name: 'Skip Go', url: 'https://go.skip.build', about: 'Moves and swaps coins between chains.' },
  { name: 'Lion DAO', url: 'https://daodao.zone/dao/terra1tkersa2mqwy2h8exj799qx2xrhdu0dkymk9psp6v0k4kz4tkxucssgluec/home', about: 'The community group behind ROAR and the pixeLions.' },
  { name: 'Boost DAO', url: 'https://www.boostdao.io/ignite/permissionless-terra', about: 'A trading post where people list their own coin and NFT deals. FUEL is its token.' },
  { name: 'Streamweave', url: 'https://streamweave.org', about: 'Pays out coins little by little, for salaries, subscriptions and rewards.' },
  { name: 'Phoenix Foundation', url: 'https://phoenix.money', about: 'The group that maintains the chain, with its list of Terra projects and its treasury page.' },
  { name: 'Dungeon Games', url: 'https://www.dungeongames.io', about: 'Free browser and phone games from Dungeon Chain, which now builds on Terra too.' },
  { name: 'DAO DAO', url: 'https://daodao.zone/dao/terra', about: 'Where community groups vote and hold shared funds.' },
  { name: 'Luna Watchtower', url: 'https://icarusthrice.github.io/luna-watchtower/', about: 'A wallet checkup for Terra. Made by Deep State, the team behind this map.' },
  { name: 'Deep State Luna', url: 'https://deepstateluna.com', about: 'The community validator behind this map, with a token scanner.' },
];
export const EXCHANGES = [
  { venue: 'Astroport', url: 'https://app.astroport.fi', about: "Terra's main exchange." },
  { venue: 'SkeletonSwap', url: 'https://skeletonswap.backbonelabs.io/terra/swap', about: "BackBone Labs' exchange, on pools built with White Whale's contracts." },
  { venue: 'Terraswap', url: 'https://app.terraswap.io', about: "One of Terra's first exchanges, still open." },
  { venue: 'Dungeon DEX', url: 'https://dex.dungeongames.io', about: "New in December 2026, from Dungeon Games. It also runs on Dungeon's own chain." },
  { venue: 'Estima', url: null, about: 'A new exchange from Eris Protocol, on its plan for 2027. We have not found a public site for it yet.' },
  { venue: 'Phoenix', url: null, about: 'Its site has closed. The pools are still on the chain.' },
  { venue: 'Ura', url: null, about: 'Its site has closed. The pools are still on the chain.' },
];
export const NFTS = [
  { name: 'Luna Paws', url: 'https://voxelkitties.com', about: 'Voxel cats born on Terra, with their own token, PAWS.' },
  { name: 'Openfields NFT', url: 'https://nft.openfields.app/', about: 'A marketplace for collections on Terra. It used to be called Atrium.' },
  { name: 'BackBone Labs', url: 'https://app.backbonelabs.io/nfts/marketplace/collections', about: 'An NFT marketplace across several Cosmos chains, Terra included.' },
  { name: 'pixeLions', url: 'https://app.backbonelabs.io/nfts/marketplace/collections/terra17z7fpaa8kah698xn5tarrcucvualdy4wsztkfc404g3garucpu6qmxp50g', about: "Lion DAO's 5,000 lions." },
  { name: 'Galactic Punks', url: 'https://deving.zone/nfts/galactic_punks', about: 'One of the old Terra collections, now on this chain.' },
  { name: 'Skeleton Punks', url: 'https://deving.zone/nfts/skeleton_punks', about: 'A collection of about 5,000 punks.' },
  { name: 'AllianceDAO', url: 'https://deving.zone/nfts/alliance_daos', about: 'A collection of 10,000 on Terra.' },
];
