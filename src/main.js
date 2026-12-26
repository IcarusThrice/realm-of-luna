// Page glue: live data in, the map and the reading panel out.
// All text that comes from the chain or the forum is set as text, never as markup.
import { ERIS_LIQUIDITY_HUB, ERIS_CONNECTORS, PEGS, USDC_INJ } from './config.js';
import { TOKENS, UNKNOWN_TOKEN, SECTORS, POOLS, ALLIANCE, OUTER } from './realm.js';
import { loadLive, loadAlliance, loadStaked, loadTribute, loadEmission, loadTokenFacts, loadQuotes, loadMarket, loadValidators, loadProposals, loadForum, loadVolumes, lunaUsd, redeemRates } from './chain.js';
import { buildSystems, mergeAlliance, stakesFor, gaugeEmission, tokenIndex, gapFlag, priceGaps, formatCountdown, formatAmount, formatMass, pairName } from './model.js';
import { ZONES, PLACES, PLACE_ORBIT, GRAVES, APPS, EXCHANGES, NFTS, CHECKED, FORUM, buildWorlds, layoutWorlds, splitPools, rankValidators, cleanTopics } from './worlds.js';
import { heatOf, heatWord, volumeOf } from './heat.js';
import { linksFor, LINKS_CHECKED } from './links.js';
import { TOPICS, COPIED } from './forum-copy.js';
import { createChart } from './scene.js';
import { logoFor, keysForSymbol } from './logos.js';
import { tokenKind, tokenAbout, tokenNotice, marketId, MARKET_IDS } from './tokens.js';

const $ = (id) => document.getElementById(id);
const EXPLORER = 'https://chainsco.pe/terra2';
const TEAM_VALIDATOR = 'terravaloper1re2zywqcy5j9a55mzln0c8wya35qluen2w5vnr';
const POOL_TYPES = { xyk: 'standard pool', concentrated: 'concentrated pool', stable: 'stable pool', transmuter: 'one-for-one swap pool' };

// --- What is known so far -----------------------------------------------------------------------
let systems = [];          // every pool and stake, with its data
let tokens = {};           // every token seen, by key
let planets = [];          // one per coin; planets[0] is LUNA, the Moon
let small = [];            // tokens with too little in pools to earn a planet
let bonded = null;         // LUNA staked, by the chain's own total
let quoted = false, quoteCount = 0, voted = true, settled = false;
let market = null;         // outside prices by CoinGecko id, or null until asked
let validators = null;     // { list, total, third } | 'failed' | null while reading
let proposals = null;      // [...] | 'failed' | null while reading
let topics = null, topicsLive = false;
let view = { kind: 'home', id: null };
let trail = null;          // the planet or place a pool was opened from

const STAMPS = 'realm-of-luna:stamps';
const stamps = new Set((() => { try { return JSON.parse(localStorage.getItem(STAMPS)) || []; } catch (err) { return []; } })());
const TAMED = 'realm-of-luna:kraken';
let tamed = (() => { try { return localStorage.getItem(TAMED) === 'yes'; } catch (err) { return false; } })();
const signals = [];        // price gaps picked up in flight on this visit
const SOUND = 'realm-of-luna:sound';
let sound = (() => { try { return localStorage.getItem(SOUND) !== 'off'; } catch (err) { return true; } })();

// --- Small helpers ----------------------------------------------------------------------------------
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'on') el.addEventListener('click', v);
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid);
  return el;
}
const link = (href, ...kids) => h('a', { href, target: '_blank', rel: 'noopener' }, ...kids);
const signed = (x) => (Math.abs(x) < 0.0005 ? '0.0%' : (x > 0 ? '+' : '\u2212') + (Math.abs(x) * 100).toFixed(Math.abs(x) < 0.1 ? 1 : 0) + '%');
const percent = (x) => (x >= 10 ? 'over 1,000%' : (x < 0 ? '\u2212' : '') + (Math.abs(x) * 100).toFixed(Math.abs(x) < 0.1 ? 1 : 0) + '%');
const money = (v, unit) => (v == null ? '' : unit === 'USD' ? '$' + (v >= 1000 ? formatAmount(v) : v >= 1 ? v.toFixed(2) : v.toPrecision(3)) : formatAmount(v) + ' ' + unit);
const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const stat = (label, note, value) => h('div', {}, h('dt', {}, label, note && h('small', {}, note)), h('dd', { class: 'live' }, value));
const reading = () => h('p', { class: 'about' }, 'Reading\u2026');
const ago = (at) => { const d = Math.floor((Date.now() - at) / 864e5); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`; };

const lunaToken = () => tokens.uluna || null;
const planetById = (id) => planets.find((p) => p.id === id);
const placeById = (id) => PLACES.find((p) => 'place:' + p.id === id);
const graveById = (id) => GRAVES.find((g) => 'grave:' + g.id === id);
const nameOf = (id) => (id === 'kraken' ? 'Kraken' : (placeById(id) || graveById(id) || planetById(id) || { name: '' }).name);
// Price gaps become gems on the lanes in flight: those in deep pools first, then in small ones.
const gapSignals = () => {
  const thin = Object.values(tokens).flatMap((t) => t.checks.filter((c) => !c.sets && c.depth >= 100 && gapFlag(c, t.unit) === 'thin').map((c) => ({ ...c, symbol: t.symbol, thin: true })));
  thin.sort((x, y) => y.depth - x.depth);
  const all = new Map();
  for (const g of [...priceGaps(tokens), ...thin]) if (!all.has(g.id)) all.set(g.id, g);
  return Array.from(all.values()).slice(0, 6).map((g) => ({ pool: g.id, gap: g.gap, title: `${g.symbol} in ${g.name}`, text: `${signed(g.gap)} against the other pools. ` + (g.thin ? 'The pool is small, so a trade of any size would close the gap' : 'It can be a real gap or an error, and fees can eat it') }));
};
const slug = (id) => (/^(place|grave):/.test(id) ? id.slice(6) : id).toLowerCase();
const mainForm = (p) => p.forms.find((f) => f.token && f.token.price != null) || p.forms[0] || null;
const logoOf = (p) => { for (const f of p.forms) { const l = logoFor(f.key, f.symbol); if (l) return l; } return p.moon ? logoFor('uluna', 'LUNA') : null; };
const colorOf = (p) => { for (const f of p.forms) if (TOKENS[f.symbol]) return TOKENS[f.symbol]; return UNKNOWN_TOKEN; };

// --- The map -------------------------------------------------------------------------------------------
const chart = createChart({
  stage: $('stage'), canvas: $('gl'), tags: $('tags'), sectors: ZONES, yard: { graves: GRAVES, place: PLACES.find((p) => p.id === 'hypnos') },
  onPick: (id) => { if (chart.flight()) chart.flight().setGoal(id); else open(id); },
  flight: {
    sound: () => sound,
    onSound(on) { sound = on; $('f-sound').setAttribute('aria-pressed', on ? 'true' : 'false'); try { localStorage.setItem(SOUND, on ? 'on' : 'off'); } catch (err) { /* storage unavailable */ } },
    onExit: () => leaveShip(),
    tamed: () => tamed,
    onTame() { tamed = true; try { localStorage.setItem(TAMED, 'yes'); } catch (err) { /* storage unavailable */ } render(); },
    onSignal(sig) { if (!signals.some((x) => x.pool === sig.pool)) signals.push(sig); render(); },
    onTakeOff() { chart.setSelected(null); },
    // Landing opens the planet's page. Returns true if this is the first visit.
    onLand(id) {
      const first = !stamps.has(id);
      stamps.add(id);
      try { localStorage.setItem(STAMPS, JSON.stringify(Array.from(stamps))); } catch (err) { /* storage unavailable */ }
      showStamps();
      show({ kind: 'world', id }, { still: true });
      return first;
    },
  },
});
if (!chart) {
  $('nogl').hidden = false;
  $('gl').hidden = true;
  $('launch').hidden = true;
}
// What Astroport's pools traded in 24 hours: undefined until asked, null when it could not be read.
let volumes;
const traded = (p) => volumeOf(p.pools, volumes);
const usd = (v) => (v >= 1 || v === 0 ? formatMass(v, 'USD') : 'Under $1');
const visitable = () => planets.length + PLACES.length;
const showStamps = () => { $('f-stamps').textContent = `${Array.from(stamps).filter((id) => planetById(id) || placeById(id)).length} of ${visitable()}`; };

function drawMap() {
  const built = buildWorlds(systems, tokens);
  planets = built.planets;
  small = built.small;
  layoutWorlds(planets);
  showStamps();
  if (!chart) return;
  const coins = planets.filter((p) => !p.moon).map((p) => ({ id: p.id, name: p.name, note: p.live ? formatMass(p.value, unit()) + ' in pools' : '', deg: p.deg, r: p.r, y: p.y, size: p.size, zone: p.zone, color: colorOf(p), logo: logoOf(p), ghost: !p.live }));
  const places = PLACES.map((p) => ({ ...p, id: 'place:' + p.id, r: p.r || PLACE_ORBIT, place: true }));
  chart.setWorlds([...coins, ...places], built.lanes);
  chart.setSignals(quoted ? gapSignals() : []);
  chart.setHeat(Object.fromEntries(planets.map((p) => [p.id, heatOf(traded(p))])));
}
const unit = () => (systems.find((s) => s.live) || { unit: 'USD' }).unit;

// --- Moving around -------------------------------------------------------------------------------------
// Open a planet or place: the camera flies in and the panel shows its page.
function open(id) {
  show({ kind: 'world', id });
  if (chart && !chart.flight()) chart.enter(id);
}
function goHome() {
  show({ kind: 'home', id: null });
  if (chart && !chart.flight()) chart.home();
}
function openPool(id) {
  trail = view.kind === 'world' ? view : trail;
  show({ kind: 'pool', id });
}
function show(next, { still = false } = {}) {
  view = next;
  render();
  $('panel').scrollTop = 0;
  if (chart) chart.setSelected(view.kind === 'world' ? view.id : null);
  const hash = view.kind === 'world' ? '#' + slug(view.id) : ' ';
  try { history.replaceState(null, '', hash === ' ' ? location.pathname + location.search : hash); } catch (err) { /* sandboxed page */ }
  // On a phone the panel sits under the map, so bring it into view. Not while flying.
  if (!still && view.kind !== 'home' && window.matchMedia('(max-width: 860px)').matches && !(chart && chart.flight())) setTimeout(() => $('panel').scrollIntoView({ behavior: 'smooth', block: 'start' }), 900);
}
function board(to) {
  if (!chart) return;
  const from = view.kind === 'world' && view.id !== to ? view.id : 'luna';
  const goal = to && to !== from ? to : from === 'place:forum' ? 'USDC' : 'place:forum';
  chart.launch(from, goal);
  $('stage').scrollIntoView({ block: 'start' });
  if (document.activeElement) document.activeElement.blur(); // so Space fires, not a button
  render();
}
function leaveShip() {
  const on = chart.flight() && chart.flight().state().landed;
  chart.endFlight();
  if (on) open(on); else goHome();
}

// --- The panel -------------------------------------------------------------------------------------------
function render() {
  const panel = $('panel');
  const page = view.kind === 'world' ? (view.id === 'kraken' ? krakenPage() : graveById(view.id) ? gravePage(view.id) : view.id.startsWith('place:') ? placePage(view.id) : planetPage(view.id)) : view.kind === 'pool' ? poolPage(view.id) : homePage();
  panel.replaceChildren(...page.flat(Infinity).filter(Boolean));
}

const back = (label, fn) => h('button', { type: 'button', class: 'crumb', on: fn }, '\u2190 ' + label);
const flyButton = (id) => chart && !chart.flight() && h('button', { type: 'button', class: 'fly', on: () => board(id) }, 'Fly here');
const head = ({ eyebrow, name, logo, about }) => h('div', { class: 'head' },
  eyebrow && h('p', { class: 'eyebrow' }, eyebrow),
  h('h2', {}, logo && h('img', { class: 'tlogo', src: logo, alt: '' }), name),
  about && h('p', { class: 'about' }, about));
const section = (title, ...kids) => h('section', {}, h('h3', {}, title), ...kids);

// A project's own site and accounts. The full address is shown, so people can check it.
const linkList = (l, skipSite) => h('div', { class: 'links' }, l.list.slice(skipSite ? 1 : 0).map((x) => link(x.href, h('b', {}, x.kind), h('span', {}, x.text))));
function linksSection(name) {
  const l = linksFor(name);
  return section('Find them', l
    ? [h('p', { class: 'about small' }, l.name), linkList(l), h('p', { class: 'about small' }, `${l.via ? `Read from the project's site and the ${l.via}` : "Read from the project's own site"} on ${LINKS_CHECKED}. Accounts can be hacked. Real admins never message you first or ask for your seed phrase.`)]
    : h('p', { class: 'about' }, 'We could not confirm any official site or account, so none is linked. Be careful with anyone who claims to be it.'));
}
const socials = (name) => { const l = linksFor(name); return l && l.list.length > 1 && linkList(l, true); };

// One row that opens something: a pool, an app, a topic, a validator.
function row({ title, right, sub, on, href, mark }) {
  const kids = [h('span', { class: 'r-title' }, title), right != null && h('span', { class: 'r-right' }, right), sub && h('small', {}, sub)];
  return href ? h('a', { class: 'row' + (mark ? ' mark-row' : ''), href, target: '_blank', rel: 'noopener' }, ...kids) : h('button', { type: 'button', class: 'row' + (mark ? ' mark-row' : ''), on }, ...kids);
}
// Warnings for coins whose bridge or issuer is closing, one per event.
function notices(keys) {
  const by = new Map();
  for (const key of keys) { const n = tokenNotice(key); if (n) { if (!by.has(n.id)) by.set(n.id, { ...n, symbols: new Set() }); by.get(n.id).symbols.add(n.symbol); } }
  return Array.from(by.values(), (n) => h('div', { class: 'alert' }, h('b', {}, n.title), h('p', {}, `Affects ${Array.from(n.symbols).join(', ')}. ${n.text} `, link(n.url, 'Read the notice'))));
}
const poolRow = (s) => row({
  title: pairName(s), right: s.live ? formatMass(s.value, s.unit) : s.amounts ? `${formatAmount(s.amounts[0].amount)}` : settled ? 'Not read' : '\u2026',
  sub: [s.kind === 'single' ? 'Staked on its own' : s.venue, !s.outer && s.stakedShare > 0 && s.kind !== 'single' && `${percent(s.stakedShare)} staked in the Alliance`].filter(Boolean).join(' \u00b7 '),
  on: () => openPool(s.id),
});

const signalRow = (x) => row({ title: x.title, right: signed(x.gap), sub: x.text, on: () => openPool(x.pool) });
function krakenPage() {
  return [
    back('Whole map', goHome),
    head({ eyebrow: tamed ? 'Your ally' : 'Something in the dust belt', name: 'The Kraken', logo: logoFor(keyOf('DEEPSTATE'), 'DEEPSTATE'), about: tamed
      ? 'You won it over. Fly near and it will remember you, swim at your side and crush the rocks in your way.'
      : 'It circles the edge of the map, and it does not like visitors. Fly close and it wakes. Ten good shots will earn its respect, or you can run: it never leaves the belt.' }),
    chart && !chart.flight() && h('button', { type: 'button', class: 'fly', on: () => board('kraken') }, tamed ? 'Go see your kraken' : 'Fly out and meet it'),
    h('p', { class: 'note' }, 'The octopus is the emblem of Deep State, the team behind this map.'),
  ];
}
// --- Hypnos, the graveyard -----------------------------------------------------------------------------
const asleep = () => GRAVES.filter((g) => g.kind !== 'hole');
const daysLeft = (g) => (g.until ? Math.ceil((g.until - Date.now()) / 864e5) : 0);
const graveRow = (g) => row({ title: g.name, right: g.kind === 'hole' ? 'Empty' : daysLeft(g) > 0 ? `${count(daysLeft(g), 'day')} left` : 'At rest', sub: g.shape, on: () => open('grave:' + g.id) });
function gravePage(id) {
  const g = graveById(id), left = daysLeft(g);
  // What is still on the map: coins caught up in the closing, or the exchange's own pools.
  const keys = g.closing ? Object.keys(tokens).filter((k) => { const n = tokenNotice(k); return n && n.id === g.closing; }) : [];
  const pools = g.venue ? systems.filter((s) => s.venue === g.venue).sort((a, b) => (b.value || 0) - (a.value || 0)) : [];
  const { shown, hidden } = splitPools(pools);
  const coins = Array.from(new Set(keys.map((k) => planets.find((p) => p.forms.some((f) => f.key === k))).filter(Boolean)));
  return [
    back('Hypnos', () => open('place:hypnos')),
    head({ eyebrow: g.kind === 'hole' ? 'Nobody rests here' : left > 0 ? 'Falling asleep' : 'At rest', name: g.name, about: g.about }),
    g.until && h('dl', { class: 'stats' }, stat(left > 0 ? 'Time left' : 'Closed', formatDay(g.until), left > 0 ? count(left, 'day') : 'Over')),
    flyButton(id),
    section('What you are looking at', h('p', { class: 'about' }, g.shape)),
    keys.length > 0 && section('Can money still get out?', notices(keys)),
    g.venue && section('Can money still get out?', h('p', { class: 'about' }, `The pools are still on the chain, so what people put in is still there. With no site, taking it out means calling the pool contract yourself or using another app that can. We have not tested a withdrawal.`), notices(pools.flatMap((x) => x.keys || []))),
    coins.length > 0 && section('Coins it touches', h('div', { class: 'chips' }, coins.map((p) => h('button', { type: 'button', on: () => open(p.id) }, logoOf(p) && h('img', { src: logoOf(p), alt: '' }), p.name)))),
    pools.length > 0 && section('Its pools', shown.map(poolRow), hidden > 0 && h('p', { class: 'about small' }, `${count(hidden, 'smaller pool')} not listed.`)),
    (g.url || g.venue) && h('p', { class: 'note' }, g.url ? link(g.url, 'Check it yourself') : pools[0] && link(`${EXPLORER}/address/${pools[0].pair}`, 'See its largest pool on the explorer'), g.venue && ` Site last checked ${CHECKED}.`),
  ];
}
const formatDay = (at) => new Date(at).toLocaleDateString('en-US', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
const keyOf = (symbol) => keysForSymbol(symbol)[0];

// The planets that traded most today.
function hotSection() {
  if (!volumes) return null;
  const list = planets.map((p) => ({ p, v: traded(p) })).filter((x) => x.v != null).sort((a, b) => b.v - a.v);
  if (!list.length) return null;
  return section('Hottest today',
    list.slice(0, 5).map(({ p, v }) => row({ title: p.name, right: usd(v), sub: heatWord(v), on: () => open(p.id) })),
    h('p', { class: 'about small' }, `Dollars traded in the last 24 hours on Astroport, by its own count: ${usd(Object.values(volumes).reduce((a, b) => a + b, 0))} in all. One swap counts for both coins, so the planets add up to more.`));
}
function homePage() {
  const chip = (id, name, logo) => h('button', { type: 'button', class: stamps.has(id) ? 'stamped' : null, title: stamps.has(id) ? 'You have landed here' : null, on: () => open(id) }, logo && h('img', { src: logo, alt: '' }), name);
  const luna = lunaToken();
  const gaps = priceGaps(tokens);
  const closing = notices(Object.keys(tokens));
  return [
    head({ name: 'Pick a planet', about: 'Each coin is one planet. The bigger it is, the more money sits in its pools. The gold lanes show which coins trade with each other.' }),
    chart && !chart.flight() && h('button', { type: 'button', class: 'fly', on: () => board() }, 'Fly the ship'),
    section('Places', h('div', { class: 'chips' }, PLACES.map((p) => chip('place:' + p.id, p.name, p.logo)))),
    section('Out there', row({ title: 'The Kraken', right: tamed ? 'Won over' : 'Not met', sub: tamed ? 'It flies with you when you come near' : 'Lives in the dust belt. Bring your shields', on: () => open('kraken') }),
      row({ title: 'Hypnos, the Graveyard', right: `${asleep().length} asleep`, sub: 'Past the dust belt. Where closed protocols rest', on: () => open('place:hypnos') }),
      signals.length ? [h('p', { class: 'about small' }, 'Signals you picked up. Each is a pool whose price is out of line with the others:'), signals.map(signalRow)] : h('p', { class: 'about small' }, 'Green gems on the lanes mark pools whose price is out of line. Fly through one to read it.')),
    hotSection(),
    closing.length > 0 && section('Closing down', closing, h('button', { type: 'button', class: 'crumb', on: () => open('place:hypnos') }, 'See them in Hypnos \u2192')),
    section('Coins', h('div', { class: 'list' },
      h('div', { class: 'chips' }, chip('luna', 'LUNA', logoFor('uluna', 'LUNA'))),
      Object.entries(ZONES).map(([key, z]) => {
        const list = planets.filter((p) => !p.moon && p.zone === key);
        return list.length ? [h('h4', {}, z.name), h('div', { class: 'chips' }, list.map((p) => chip(p.id, p.name, logoOf(p))))] : null;
      })), settled && small.length > 0 && h('details', { class: 'fold' }, h('summary', {}, `${count(small.length, 'more token')}, too small for a planet`), h('p', { class: 'about small' }, 'Each has under $500 in pools. They are listed so nobody is forgotten.'), small.map((p) => row({ title: p.name, right: p.live ? formatMass(p.value, unit()) : 'No price', sub: p.pools.map((s) => `${pairName(s)} on ${s.venue}`).join(', '), on: () => openPool(p.pools[0].id) })))),
    section('Price gaps', h('p', { class: 'about' }, !quoted ? 'Waiting for quotes from the pools.'
      : !quoteCount ? 'The pools could not be asked for quotes just now. Reload to try again.'
      : gaps.length ? 'These pools price a coin differently from the rest, by more than fees explain. It can be a real gap or an error, and it is not a promise of profit.'
      : 'Every pool with real depth agrees within fees right now.'),
    gaps.slice(0, 6).map((g) => row({ title: `${g.symbol} in ${g.name}`, right: signed(g.gap), sub: `${money(g.implied, g.unit)} here \u00b7 pool holds ${formatMass(g.depth, g.unit)}`, on: () => openPool(g.id) }))),
    h('details', { class: 'fold' }, h('summary', {}, 'How to read the map'), h('dl', { class: 'key' }, [
      ['Planet', 'One coin, with every version of it inside. USDC reached Terra by three bridges, but it is one planet.'],
      ['Pools', 'Every pool holding $50 or more on the seven exchanges we have found on Terra, plus everything in the Alliance. Last checked against the chain on ' + CHECKED + '.'],
      ['The Moon', "LUNA, Terra's own coin."],
      ['Fire and frost', 'How much a coin traded in the last 24 hours. Frost is under about $50, fire grows from there, and $10,000 or more burns brightest. No fire and no frost means nobody publishes its volume. Only Astroport does.'],
      ['Lane', 'The pools that trade two coins against each other. Thicker means more money.'],
      ['Ringed planet', 'A place, not a coin: the forum, validators, exchanges, apps and NFTs.'],
      ['Hollow planet', 'Not read from the chain yet, or it could not be.'],
      ['Alliance', 'The Terra Liquidity Alliance, which pays LUNA rewards to people who stake their pool shares through Eris.'],
      ['Prices', luna && luna.unit === 'USD' ? 'What the pools on Terra pay for a small trade, taking one USDC from Injective as one dollar.' : 'Worked out from the pools on Terra.'],
    ].flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]))),
    h('p', { class: 'note' }, 'This site only reads public data. It never asks for a wallet. Nothing here is financial advice. ', h('a', { href: 'discover' }, 'Pair finder')),
  ];
}

function planetPage(id) {
  const p = planetById(id);
  if (!p) return [back('Whole map', goHome), h('p', { class: 'about' }, 'This planet is not on the map any more.')];
  const f = mainForm(p), t = f && f.token, priced = t && t.price != null;
  const { shown, hidden } = splitPools(p.pools);
  const facts = h('dl', { class: 'stats' },
    stat('Price', priced ? (p.forms.length > 1 ? `For ${f.symbol}, from pools on Terra` : 'From pools on Terra') : null, priced ? money(t.price, t.unit) : settled ? 'No price' : '\u2026'),
    stat('In pools', `Across ${count(p.pools.filter((s) => s.kind !== 'single').length, 'pool')} on this map`, p.live ? formatMass(p.value, unit()) : settled ? 'Not read' : '\u2026'),
    stat('Traded in 24 hours', traded(p) == null ? 'Only Astroport publishes this' : `${heatWord(traded(p))}. Counts its Astroport pools`, traded(p) != null ? usd(traded(p)) : volumes === undefined ? '\u2026' : 'Not known'));
  if (t && t.redeem && t.price != null) facts.append(stat('Redeems for', `${t.redeem.of === 'uluna' ? t.redeem.rate.toFixed(3) + ' LUNA' : 'What it is backed by'}, by its own contract, after an unstaking wait of about three weeks`, money(t.redeem.price, t.unit)));
  if (f && f.key && p.forms.length === 1) {
    const supply = stat('On Terra', f.key.startsWith('ibc/') ? 'Brought here from another chain' : 'All that exists', '\u2026');
    facts.append(supply);
    let bonded = null;
    if (p.moon) { bonded = stat('Staked', 'Held with validators', '\u2026'); facts.append(bonded); }
    loadTokenFacts(f.key).then((x) => {
      supply.lastChild.textContent = x.supply > 0 ? formatAmount(x.supply) : 'Not read';
      if (bonded) bonded.lastChild.textContent = x.bonded > 0 && x.supply > 0 ? `${formatAmount(x.bonded)} (${percent(x.bonded / x.supply)})` : 'Not read';
    });
  }
  return [
    back('Whole map', goHome),
    head({ eyebrow: p.moon ? 'The Moon' : (ZONES[p.zone] || {}).name, name: p.name, logo: logoOf(p), about: p.about || (f && f.key && tokenAbout(f.key)) || (f && f.key ? 'This map has no description for this token. It is shown under the name its own contract reports.' : '') }),
    notices(p.forms.map((x) => x.key)),
    flyButton(id),
    facts,
    linksSection(p.moon ? 'LUNA' : p.id), // by our own id, so a copycat token never gets a real project's links
    p.forms.length > 1 && section('Versions', h('p', { class: 'about' }, 'Same coin, different token. Check which one a pool or app wants.'), p.forms.map(versionRow)),
    section(p.moon ? 'Biggest pools' : 'Pools', poolList(shown, hidden)),
    priceCheck(p),
    f && f.key && !p.moon && p.forms.length === 1 && address(f.key),
  ];
}

function poolList(shown, hidden) {
  const FIRST = 8;
  const box = h('div', {}, shown.slice(0, FIRST).map(poolRow));
  const rest = shown.slice(FIRST);
  const note = hidden ? h('p', { class: 'about small' }, `${count(hidden, 'more pool')} under $25 ${hidden === 1 ? 'is' : 'are'} left out.`) : null;
  if (rest.length) { const more = h('button', { type: 'button', class: 'back', on: () => more.replaceWith(...rest.map(poolRow)) }, `Show ${rest.length} more`); box.append(more); }
  if (note) box.append(note);
  return box;
}

function versionRow(f) {
  const t = f.token;
  return h('div', { class: 'version' },
    h('img', { src: logoFor(f.key, f.symbol) || '', alt: '', hidden: !logoFor(f.key, f.symbol) }),
    h('div', {}, h('b', {}, f.symbol), h('small', {}, (f.key && tokenAbout(f.key)) || (f.key ? tokenKind(f.key) : 'Not read from the chain yet')), f.key && address(f.key)),
    h('span', {}, t && t.price != null ? money(t.price, t.unit) : '\u2013'));
}

function address(key) {
  const b = h('button', { type: 'button' }, 'Copy address');
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(key); b.textContent = 'Copied'; } catch (err) { b.textContent = 'Could not copy'; }
    setTimeout(() => { b.textContent = 'Copy address'; }, 1600);
  });
  return h('div', { class: 'addr' }, h('code', { title: key }, key.length > 30 ? key.slice(0, 14) + '\u2026' + key.slice(-8) : key), b, key.startsWith('terra1') && link(`${EXPLORER}/address/${key}`, 'View'));
}

// The same coin, priced by every pool that holds it and by the outside market.
function priceCheck(p) {
  if (!p.live) return null;
  const all = p.forms.flatMap((f) => ((f.token && f.token.checks) || []).filter((c) => !c.sets).map((c) => ({ ...c, unit: f.token.unit, flag: gapFlag(c, f.token.unit), symbol: f.symbol })));
  const off = all.filter((c) => c.flag !== 'line');
  const f = mainForm(p), mid = f && f.key && marketId(f.key), out = market && mid ? market[mid] : null;
  const rows = off.slice(0, 5).map((c) => row({ title: c.name, right: signed(c.gap), sub: `${money(c.implied, c.unit)} per ${c.symbol}` + (c.flag === 'thin' ? ' \u00b7 too thin to trade against' : ' \u00b7 more than fees explain'), on: () => openPool(c.id) }));
  if (out && f.token.unit === 'USD') {
    const hours = (Date.now() - out.at) / 3.6e6;
    rows.push(h('div', { class: 'row flat' }, h('span', { class: 'r-title' }, 'Outside Terra (DefiLlama)'), h('span', { class: 'r-right' }, signed(out.price / f.token.price - 1)), h('small', {}, `${money(out.price, 'USD')} per ${f.symbol}` + (hours < 6 ? '' : ' \u00b7 more than six hours old'))));
  }
  const line = !quoted ? 'Waiting for quotes from the pools.' : !all.length ? 'No second pool to compare with.' : off.length ? `${all.length - off.length} of ${count(all.length, 'pool')} ${all.length === 1 ? 'agrees' : 'agree'}. ${off.length === 1 ? 'This one does not:' : 'These do not:'}` : all.length === 1 ? 'The one pool compared agrees within fees.' : `All ${all.length} pools compared agree within fees.`;
  return section('Do the pools agree?', h('p', { class: 'about' }, line), rows);
}

function poolPage(id) {
  const s = systems.find((x) => x.id === id);
  const from = trail || { kind: 'home' };
  const leave = back(from.kind === 'world' ? nameOf(from.id) : 'Whole map', () => (from.kind === 'world' ? show(from) : goHome()));
  if (!s) return [leave, h('p', { class: 'about' }, 'This pool is not on the map any more.')];
  const single = s.kind === 'single', inside = !s.outer;
  const held = s.amounts ? s.amounts.map((x) => `${formatAmount(x.amount)} ${x.symbol}`).join(' + ') : null;
  const tr = s.tribute;
  const bonus = tr && tr.items.length ? tr.items.map((x) => (x.amount == null ? x.symbol : `${formatAmount(x.amount)} ${x.symbol}`)).join(' + ') : null;
  const voteText = typeof s.fleet === 'number' ? (s.fleet * 100).toFixed(1) + '%' : voted ? 'Not read' : 'None recorded';
  return [
    leave,
    head({ eyebrow: single ? 'Staked on its own' : `${s.venue} ${POOL_TYPES[s.type] || 'pool'}`, name: pairName(s), about: single ? 'A single coin staked in the Alliance, with no pool.' : 'People put both coins in. Traders swap one for the other and pay a small fee.' }),
    notices(s.keys || []),
    h('dl', { class: 'stats' },
      stat(single ? 'Staked' : 'In the pool', held, s.live ? formatMass(s.value, s.unit) : s.amounts ? 'No price' : settled ? 'Not read' : '\u2026'),
      !single && volumes && s.pair in volumes && stat('Traded in 24 hours', 'As Astroport reports it', usd(volumes[s.pair])),
      s.quote && stat('Trading fee', 'Taken from each swap', percent(s.quote.fee)),
      inside && !single && stat('Staked in the Alliance', 'The part of the pool that can earn LUNA rewards', s.stakedShare != null ? `${percent(s.stakedShare)}${s.staked != null ? ` (${formatMass(s.staked, s.unit)})` : ''}` : 'Not read'),
      inside && stat('Votes', voted ? `Share of the ${SECTORS[s.sector].gauge} group's votes this week` : 'The Alliance contract shows no votes for this week', voteText),
      inside && typeof s.fleet === 'number' && stat('Yearly rewards', 'An estimate, without trading fees', s.yield != null ? '~' + percent(s.yield) : 'Not known'),
      inside && bonus && stat('Voter bonus', bonus, tr.value > 0 ? formatMass(tr.value, s.unit) : 'No price')),
    !inside && h('p', { class: 'note' }, 'Not in the Liquidity Alliance, so it earns trading fees only.'),
    section('Planets in this pool', h('div', { class: 'chips' }, planets.filter((p) => p.pools.includes(s)).map((p) => h('button', { type: 'button', on: () => open(p.id) }, logoOf(p) && h('img', { src: logoOf(p), alt: '' }), p.name)))),
    h('div', { class: 'acts' }, inside && link(ERIS_LIQUIDITY_HUB, 'Open on Eris'), s.pair && link(`${EXPLORER}/address/${s.pair}`, 'View contract')),
  ];
}

// --- The places ------------------------------------------------------------------------------------------------
let topicFilter = 'All', allValidators = false;
function placePage(id) {
  const place = placeById(id);
  if (!place) return homePage();
  const top = [back('Whole map', goHome)];
  const title = (about) => head({ eyebrow: place.note, name: place.name, logo: place.logo, about });
  const fly = flyButton(id);
  if (place.id === 'hypnos') return [...top, title('Here sleep the protocols. When one closes or is lost, it gets a grave out here, with the kind of star death that fits. The night watchman keeps the lantern lit.'), fly,
    section('The graves', asleep().map(graveRow)),
    section('Kept empty', GRAVES.filter((g) => g.kind === 'hole').map(graveRow)),
    h('p', { class: 'note' }, 'Only confirmed closures get a grave, never rumours. Each one links to where you can check it.')];
  if (place.id === 'forum') {
    const open = Array.isArray(proposals) ? proposals.filter((p) => p.voting) : [], waiting = Array.isArray(proposals) ? proposals.filter((p) => !p.voting && p.ends > Date.now()) : [];
    const propRow = (p) => row({ title: `${p.id}: ${p.title}`, right: p.yes != null ? `${(p.yes * 100).toFixed(1)}% yes` : null, sub: (p.voting ? 'Voting ends' : 'Needs its deposit') + ' in ' + formatCountdown(p.ends - Date.now()), href: p.thread || `https://ping.pub/terra/gov/${p.id}` });
    const kinds = ['All', ...new Set((topics || []).map((t) => t.category))];
    const list = (topics || []).filter((t) => topicFilter === 'All' || t.category === topicFilter);
    return [...top, title('Where Terra argues, plans and decides. Props are voted on by people who stake LUNA.'), fly,
      section('Voting now', proposals === null ? reading() : proposals === 'failed' ? h('p', { class: 'about' }, 'The votes could not be read just now.') : open.length ? open.map(propRow) : h('p', { class: 'about' }, 'Nothing is being voted on right now.'), open.length ? h('p', { class: 'about small' }, 'Yes is the share of yes among yes, no and veto votes so far. It moves until voting ends.') : null),
      waiting.length ? section('Waiting for a deposit', waiting.map(propRow)) : null,
      section('Latest on the forum',
        !topics ? reading() : [
          !topicsLive && h('p', { class: 'about small' }, `The live list could not be reached, so this is a copy from ${COPIED}.`),
          h('div', { class: 'chips' }, kinds.map((k) => h('button', { type: 'button', 'aria-pressed': k === topicFilter ? 'true' : 'false', on: () => { topicFilter = k; render(); } }, k))),
          list.slice(0, 12).map((t) => row({ title: t.title, sub: `${t.category} \u00b7 ${count(t.replies, 'reply', 'replies')}${t.at ? ' \u00b7 ' + ago(t.at) : ''}`, href: t.url }))]),
      h('div', { class: 'acts' }, link(FORUM, 'Open the forum'), link(`${FORUM}/c/ideas/6`, 'Share an idea'))];
  }
  if (place.id === 'validators') {
    const about = title('Validators run the computers that keep Terra going. People stake LUNA with them, and they vote on props.');
    if (!validators || validators === 'failed') return [...top, about, fly, validators ? h('p', { class: 'about' }, 'The validators could not be read just now. Reload to try again.') : reading()];
    const { list, total, third } = validators;
    const valRow = (v) => row({ title: `${v.rank}. ${v.name}`, right: formatAmount(v.stake), sub: `${(v.share * 100).toFixed(2)}% of the stake \u00b7 ${percent(v.commission)} commission` + (v.address === TEAM_VALIDATOR ? ' \u00b7 the team behind this map' : ''), href: `${EXPLORER}/validator/${v.address}`, mark: v.address === TEAM_VALIDATOR });
    const shown = allValidators ? list : list.slice(0, 10);
    const team = !allValidators && list.find((v) => v.address === TEAM_VALIDATOR && v.rank > 10);
    return [...top, about, fly,
      h('dl', { class: 'stats' }, stat('Active now', null, String(list.length)), stat('Stake behind them', "Each validator's own figure, added up. It can differ from the chain's staked total", formatAmount(total)),
        stat('Hold a third', 'If this many went offline together, the chain would stop', count(third, 'validator'))),
      section('By stake', shown.map(valRow), !allValidators && list.length > 10 && h('button', { type: 'button', class: 'back', on: () => { allValidators = true; render(); } }, `Show all ${list.length}`)),
      team && section('Who made this map', valRow(team))];
  }
  if (place.id === 'exchanges') {
    return [...top, title('An exchange holds pools of coins, so you can swap one for another without a middleman.'), fly,
      EXCHANGES.map((x) => {
        const pools = systems.filter((s) => s.kind === 'pair' && s.venue === x.venue).sort((a, b) => (b.value || 0) - (a.value || 0));
        const live = pools.filter((s) => s.live);
        return section(x.venue, h('p', { class: 'about' }, `${x.about} ${live.length ? `${count(live.length, 'pool')} on this map, holding ${formatMass(live.reduce((t, s) => t + s.value, 0), unit())}.` : settled ? 'None of its pools could be read just now.' : ''}`),
          live.slice(0, 5).map(poolRow), x.url && h('div', { class: 'acts' }, link(x.url, `Open ${x.venue}`)), socials(x.venue));
      })];
  }
  const cards = place.id === 'nfts' ? NFTS : APPS;
  return [...top, title(place.id === 'nfts' ? 'Art and collectibles you can own on Terra.' : 'Things you can do with LUNA and friends.'), fly,
    h('section', {}, cards.map((a) => [row({ title: a.name, right: '\u2197', sub: a.about, href: a.url }), socials(a.name)])),
    h('p', { class: 'note' }, `Links were opened and checked on ${CHECKED}. A listing is not a recommendation: apps can fail or be hacked, so only use what you can afford to lose.`)];
}

// --- The header ------------------------------------------------------------------------------------------------------
function readouts() {
  const luna = lunaToken();
  if (luna && luna.price != null) $('r-price').textContent = money(luna.price, luna.unit === 'USD' ? 'USD' : 'LUNA');
  const live = systems.filter((s) => s.live && s.kind === 'pair'), all = systems.filter((s) => s.kind === 'pair');
  if (settled) {
    $('r-pools').textContent = live.length ? formatMass(live.reduce((t, s) => t + s.value, 0), live[0].unit) : 'Not read';
    $('r-data').textContent = live.length ? `${live.length} of ${all.length}` : 'Chain unreachable';
    if (!luna || luna.price == null) $('r-price').textContent = 'Not read';
  }
  if (validators) { const ok = validators !== 'failed'; $('r-vals').textContent = ok ? String(validators.list.length) : 'Not read'; }
  if (bonded != null) $('r-staked').textContent = bonded > 0 ? formatAmount(bonded) : 'Not read';
  if (proposals) $('r-votes').textContent = proposals === 'failed' ? 'Not read' : String(proposals.filter((p) => p.voting).length);
}
// New data: redraw the map and the open page, keeping the reader's place.
function refresh(next) {
  if (next) { systems = next; tokens = tokenIndex(systems); drawMap(); if (chart) chart.setSelected(view.kind === 'world' && !(chart.flight() && !chart.flight().state().landed) ? view.id : null); }
  const at = $('panel').scrollTop;
  render();
  $('panel').scrollTop = at;
  readouts();
}

// --- Start ---------------------------------------------------------------------------------------------------------------
$('zin').addEventListener('click', () => chart && chart.zoom(0.85));
$('zout').addEventListener('click', () => chart && chart.zoom(1.18));
$('reset').addEventListener('click', goHome);
$('lanes').addEventListener('change', (e) => chart && chart.setLanes(e.target.checked));
$('heat').addEventListener('change', (e) => chart && chart.showHeat(e.target.checked));
$('launch').addEventListener('click', () => board());
$('f-exit').addEventListener('click', leaveShip);
$('f-sound').setAttribute('aria-pressed', sound ? 'true' : 'false');

refresh(buildSystems(POOLS));
{
  // A link such as #usdc or #forum opens that planet.
  const want = decodeURIComponent(location.hash.slice(1)).toLowerCase();
  const id = want && ['kraken', ...PLACES.map((p) => 'place:' + p.id), ...GRAVES.map((g) => 'grave:' + g.id), ...planets.map((p) => p.id)].find((x) => slug(x) === want);
  if (id) open(id);
}

loadValidators().then((v) => { validators = rankValidators(v); }, () => { validators = 'failed'; }).then(() => refresh());
loadTokenFacts('uluna').then((x) => { bonded = x.bonded || 0; readouts(); });
loadProposals().then((p) => { proposals = p; }, () => { proposals = 'failed'; }).then(() => refresh());
loadVolumes().then((v) => { volumes = v; $('heat-box').hidden = !v; refresh(systems); });
loadForum().then((t) => { topicsLive = !!t; topics = cleanTopics(t || TOPICS); refresh(); });

(async () => {
  // The gauge contracts say what is in the Alliance. If they cannot be read, fall back to
  // the built-in list. Known pools that have left the Alliance stay on the map.
  let pools = POOLS, gaugeAssets = [];
  try {
    const alliance = await loadAlliance();
    if (alliance.assets.length) {
      gaugeAssets = alliance.assets;
      voted = alliance.voted;
      pools = mergeAlliance(gaugeAssets, ALLIANCE, OUTER, SECTORS);
      const have = new Set(pools.map((p) => p.pair).filter(Boolean));
      pools.push(...ALLIANCE.filter((p) => p.pair && !have.has(p.pair)).map((p) => ({ ...p, outer: true, sector: null })));
    }
  } catch (err) {
    console.warn('Realm of Luna: the gauges could not be read, using the built-in list.', err);
  }
  const [{ live, supply, raw, errors }, staked, tributes, chainPay, price, redeem] = await Promise.all([loadLive(pools), loadStaked(gaugeAssets), loadTribute(), loadEmission(), lunaUsd(), redeemRates()]);
  const emission = chainPay ? gaugeEmission({ ...chainPay, connectors: ERIS_CONNECTORS }) : {};
  if (errors.length) console.warn('Realm of Luna: some pools could not be read.', errors);
  settled = true;
  if (!Object.keys(live).length) { quoted = true; refresh(buildSystems(pools)); return; }
  const opts = { pegs: PEGS, redeem, usdKey: USDC_INJ, lunaUsd: price, stakes: stakesFor(pools, staked, supply), tributes, emission };
  refresh(buildSystems(pools, live, opts));
  // Second pass, in the background: ask each pool what a small trade really pays, and ask
  // DefiLlama for outside prices.
  loadQuotes(pools, raw).then((quotes) => {
    quoted = true;
    quoteCount = Object.keys(quotes).length;
    refresh(buildSystems(pools, live, { ...opts, quotes }));
  });
  loadMarket(MARKET_IDS).then((m) => { market = m; refresh(); });
})();
