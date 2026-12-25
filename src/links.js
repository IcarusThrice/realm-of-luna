// Where each project can be found. A wrong link here could send someone to a scam, so:
// - every link was read off the project's own website, never copied from a coin listing
//   (listings go stale: one still names a domain that has expired and is up for sale);
// - Discord is linked only through the project's own domain, because invite codes can
//   lapse and be claimed by someone else;
// - what could not be confirmed is left out.
// The one exception is `via`: read from the Cosmos chain registry, whose changes are reviewed.
export const LINKS_CHECKED = '25 December 2026';
export const LINKS = {
  terra: { name: 'Phoenix Foundation', site: 'https://phoenix.money', x: 'phoenix_dir', telegram: 'TerraNetworkLobby', discord: 'https://discord.phoenix.money', forum: 'https://forum.phoenix.money' },
  eris: { name: 'Eris Protocol', site: 'https://www.erisprotocol.com', x: 'eris_protocol', telegram: 'eris_protocol' },
  solid: { name: 'Solid and Capapult', site: 'https://www.solidcapa.com', x: 'solid_capa', telegram: 'SolidTG' },
  creda: { name: 'Creda', site: 'https://creda.finance', x: 'creda_finance', telegram: 'creda_finance' },
  backbone: { name: 'BackBone Labs', site: 'https://app.backbonelabs.io' },
  boost: { name: 'Boost DAO', site: 'https://www.boostdao.io', x: 'Boost_DAO', telegram: 'boost_dao' },
  dungeon: { name: 'Dungeon Games', site: 'https://www.dungeongames.io', x: 'cryptodungeonma', telegram: 'cryptodungeonen' },
  astroport: { name: 'Astroport', site: 'https://astroport.fi', x: 'astroport_fi', telegram: 'astroport_fi', discord: 'https://discord.astroport.fi' },
  lion: { name: 'Lion DAO', site: 'https://daodao.zone/dao/terra1tkersa2mqwy2h8exj799qx2xrhdu0dkymk9psp6v0k4kz4tkxucssgluec/home', label: 'DAO page' },
  paws: { name: 'Luna Paws', site: 'https://voxelkitties.com' },
  deepstate: { name: 'Deep State Luna', site: 'https://deepstateluna.com', x: 'DeepStateLuna' },
  stader: { name: 'Stader', site: 'https://www.staderlabs.com', x: 'staderlabs', telegram: 'staderlabs' },
  stride: { name: 'Stride', site: 'https://app.stride.zone' },
  circle: { name: 'Circle', site: 'https://www.circle.com/usdc', x: 'circle' },
  tether: { name: 'Tether', site: 'https://tether.to', x: 'Tether_to', via: 'Cosmos chain registry' },
  monerium: { name: 'Monerium', site: 'https://monerium.com', x: 'monerium', discord: 'https://monerium.com/invite/discord' },
  wbtc: { name: 'WBTC', site: 'https://www.wbtc.network', x: 'WrappedBTC', telegram: 'wbtc_community' },
  paxos: { name: 'Paxos', site: 'https://www.paxos.com/pax-gold', x: 'Paxos' },
  cosmos: { name: 'Cosmos', site: 'https://cosmos.network', x: 'cosmos' },
  injective: { name: 'Injective', site: 'https://injective.com', x: 'Injective', telegram: 'joininjective' },
  ethereum: { name: 'ethereum.org', site: 'https://ethereum.org', x: 'ethdotorg', discord: 'https://ethereum.org/discord/' },
};

// Planet or app name to project. WHALE and VKR have no project page we could confirm.
export const LINKS_OF = {
  LUNA: 'terra', ampLUNA: 'eris', arbLUNA: 'eris', bLUNA: 'backbone', stLUNA: 'stride', LunaX: 'stader',
  USDC: 'circle', USDT: 'tether', EURe: 'monerium', SOLID: 'solid', CAPA: 'solid', wBTC: 'wbtc', PAXG: 'paxos', ATOM: 'cosmos', INJ: 'injective', ETH: 'ethereum',
  DGN: 'dungeon', ASTRO: 'astroport', DEEPSTATE: 'deepstate', FUEL: 'boost', ROAR: 'lion', PAWS: 'paws',
  'Eris Protocol': 'eris', Solid: 'solid', Creda: 'creda', 'Boost DAO': 'boost', 'Phoenix Foundation': 'terra', 'Dungeon Games': 'dungeon', 'Deep State Luna': 'deepstate',
  Astroport: 'astroport', 'Dungeon DEX': 'dungeon',
};

const host = (u) => new URL(u).host.replace(/^www\./, '');
// The links to show for a name: [{ kind, text, href }], or null when none is confirmed.
// The text always shows the real address or handle, so people can see where they are going.
export function linksFor(name) {
  const l = LINKS[LINKS_OF[name]];
  if (!l) return null;
  return { name: l.name, via: l.via || null, list: [
    { kind: l.label || 'Website', text: host(l.site), href: l.site },
    l.x && { kind: 'X', text: '@' + l.x, href: 'https://x.com/' + l.x },
    l.telegram && { kind: 'Telegram', text: 't.me/' + l.telegram, href: 'https://t.me/' + l.telegram },
    l.discord && { kind: 'Discord', text: host(l.discord), href: l.discord },
    l.forum && { kind: 'Forum', text: host(l.forum), href: l.forum },
  ].filter(Boolean) };
}
