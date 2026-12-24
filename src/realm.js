// The curated chart: which pools appear and where they sit.
//
// ALLIANCE is the Terra Liquidity Alliance list, by gauge, as shown on the Eris
// Liquidity Hub (erisprotocol.com/terra/liquidity-hub). Astroport pair addresses and
// pool types come from the pair finder at /discover. At run time the chart reads the
// real list from the Eris gauge contract; this copy lends ids, token order and crown
// marks to matching pools, and stands in if the gauge cannot be read.
// OUTER is every other pool the finder saw, on any exchange, with $50 or more in it.
// Look-alike tokens are left out.
// Crown marks: pools named as holding chain-owned liquidity (Terra proposal 4844 and
// Phoenix's treasury posts).

export const TOKENS = {
  LUNA: '#f1e6b8', ampLUNA: '#e7a08a', arbLUNA: '#f0a35a', boneLUNA: '#d8d2c0', bLUNA: '#e9c46a', stLUNA: '#e6b3a1', LunaX: '#c9b8f0',
  'USDC.inj': '#4f8fe0', 'USDC.noble': '#3f78c9', 'USDC.axl': '#6aa3ea', USDT: '#3fae8f', 'USDT.axl': '#5cc0a4', EURe: '#5b7fe8', SOLID: '#6fc0b0',
  ATOM: '#8f93c8', dATOM: '#a6a9d9', stATOM: '#b3a2d6', INJ: '#39c6d9', PAXG: '#c9b037', 'wBTC.atom': '#d9772a', 'wBTC.creda.a': '#e08b45',
  wstETH: '#7fb2e5', 'wETH.axl': '#9aa7c7',
  ASTRO: '#7a6fe0', 'ASTRO.cw20': '#9388e6', xASTRO: '#5f55c9', CAPA: '#b58ad6', ampCAPA: '#9b74c4', FUEL: '#4fb7e6', ROAR: '#e3c93f', ampROAR: '#c9564f',
  VKR: '#58c98b', DEEPSTATE: '#b3392f', PAWS: '#c98a5a', 'ASTRO.terra': '#7a6fe0', 'wBTC.axl': '#d9772a', WHALE: '#5f9fb8', DGN: '#c9862b', ampWHALE: '#5f9fb8', boneWHALE: '#5f9fb8',
};
export const UNKNOWN_TOKEN = '#b8bdd0';

// The four reward gauges, each a quarter of the plate. `from` and `span` are degrees.
export const SECTORS = {
  stable: { name: 'The Stable Reach', gauge: 'Stable', color: '#5fb5a6', from: 90, span: 90 },
  project: { name: 'The Project Frontier', gauge: 'Project', color: '#e0975a', from: 0, span: 90 },
  bluechip: { name: 'The Bluechip Expanse', gauge: 'Bluechip', color: '#8f9be0', from: 270, span: 90 },
  single: { name: 'The Single Stars', gauge: 'Single', color: '#c98fd0', from: 180, span: 90 },
};

export const ALLIANCE = [
  { id: 'luna-eure', a: 'LUNA', b: 'EURe', sector: 'stable', kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, pair: 'terra1vhxl8ggscmhae3muvwvs2vs8ppprzqf07xngcdp798fwnrcksjxszqfa8n' },
  { id: 'luna-usdc-inj', a: 'LUNA', b: 'USDC.inj', sector: 'stable', kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, pair: 'terra1heml6j6ewfmjj845vmhm27a4xt9hfgs67uv8qfsjkyza0auelyksmm6cxv' },
  { id: 'luna-usdt', a: 'LUNA', b: 'USDT', sector: 'stable', kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, pair: 'terra1aategw0787y4fyunmwdvdqraxfc8jtxykyed2skx3p5fd3lkgkmsqry7pz' },
  { id: 'luna-astro', a: 'LUNA', b: 'ASTRO', sector: 'project', kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, pair: 'terra1nwepezm3mghyxm7fjfhfr2d4jwqzndtncf9tclgunqfcwhe52mpq4sxaqr' },
  { id: 'luna-capa', a: 'LUNA', b: 'CAPA', sector: 'project', kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, pair: 'terra183wqgrwa2k0uvlz99j57c496gfuwgtaccrhv4stcjzv3ydacl9zq0hmf25' },
  { id: 'luna-fuel', a: 'LUNA', b: 'FUEL', sector: 'project', kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, pair: 'terra10yfnsqn20rzlnlzkeva5255q27zp6ws9te9uuql9e0lacfcze7zsffjct5' },
  { id: 'luna-roar', a: 'LUNA', b: 'ROAR', sector: 'project', kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, pair: 'terra189v2ewgfx5wdhje6geefdtxefeemujplk8qw2wx3x5hdswn95l8qf4n2r0' },
  { id: 'luna-solid', a: 'LUNA', b: 'SOLID', sector: 'project', kind: 'pair', venue: 'Astroport', type: 'xyk', crown: false, pair: 'terra1e45ctmel6t5m9vdgxv3zxh3ecflkfcd6mr42sluzrqnhveqmy3fss338s7' },
  { id: 'luna-ampluna', a: 'LUNA', b: 'ampLUNA', sector: 'project', kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: true, pair: 'terra1cupwgntu082ypw2ztgtxfzcenexcu6ggp5zzunn3yzfwgrvdcclqgjrjqg' },
  { id: 'luna-boneluna', a: 'LUNA', b: 'boneLUNA', sector: 'project', kind: 'pair', venue: 'SkeletonSwap', type: null, crown: false, pair: null },
  { id: 'usdc-inj-solid', a: 'USDC.inj', b: 'SOLID', sector: 'project', kind: 'pair', venue: 'Astroport', type: 'stable', crown: false, pair: 'terra1mkt8nv7q2u0aj4zpndh23642cnkztg66x65dlj0vhluyk95m8lys9lp2cv' },
  { id: 'luna-atom', a: 'LUNA', b: 'ATOM', sector: 'bluechip', kind: 'pair', venue: 'Astroport', type: 'xyk', crown: false, pair: 'terra1j3d29y506cvtavdpakdzl6e0g2xcskvmmulsetcd0jfwrpr8eu9qfe0dmf' },
  { id: 'luna-atom-skeleton', a: 'LUNA', b: 'ATOM', sector: 'bluechip', kind: 'pair', venue: 'SkeletonSwap', type: null, crown: false, pair: null },
  { id: 'luna-inj', a: 'LUNA', b: 'INJ', sector: 'bluechip', kind: 'pair', venue: 'Astroport', type: 'xyk', crown: false, pair: 'terra10m23jmgtx0lvc6v5gffdmcutlmrgy9pnf8wun4mxft2xd3dnqdvsv392j5' },
  { id: 'luna-paxg', a: 'LUNA', b: 'PAXG', sector: 'bluechip', kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, pair: 'terra1xgdyzzhs2v2ne3us2kyj5ry47fwc7uk44k035dyyygq42xechwwqlddmcr' },
  { id: 'luna-wbtc-atom', a: 'LUNA', b: 'wBTC.atom', sector: 'bluechip', kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, pair: 'terra1mea829xtsnxwv4l9lhzs0tzpnyamjpz5y45a9tpp06jgdhjd48yqc4ales' },
  { id: 'usdc-inj-eure', a: 'USDC.inj', b: 'EURe', sector: 'bluechip', kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, pair: 'terra1yvzl23jv3rjkewz56uj63mgpu5rdpqxfm8lcqa57f5jlzlwly7nqxevatd' },
  { id: 'luna-arbluna', a: 'LUNA', b: 'arbLUNA', sector: 'single', kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, pair: 'terra1p9lcjw8knxhtv2pyr9wa8e2ushjnjllljvsuu9cugv7trqynjzasz4x52j' },
  { id: 'paxg-wbtc-atom', a: 'PAXG', b: 'wBTC.atom', sector: 'single', kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: true, pair: 'terra1g55qjcptzqgdyqfgzu5mj8x82955rvlxy4c37z5t6ldgz7cz033q0xr2lx' },
  { id: 'usdc-inj-usdt', a: 'USDC.inj', b: 'USDT', sector: 'single', kind: 'pair', venue: 'Astroport', type: 'stable', crown: false, pair: 'terra1vpwqtw2xky26mh25dlcgwyy8fqj3zatxjdu6e9z8dge4rrppj5nqdmpjwj' },
  { id: 'ampcapa', a: 'ampCAPA', b: null, sector: 'single', kind: 'single', venue: 'Eris', type: null, crown: false, pair: null },
  { id: 'amproar-roar-skeleton', a: 'ampROAR', b: 'ROAR', sector: 'single', kind: 'pair', venue: 'SkeletonSwap', type: null, crown: false, pair: null },
  { id: 'wbtc-creda', a: 'wBTC.creda.a', b: null, sector: 'single', kind: 'single', venue: 'Creda', type: null, crown: false, pair: null },
  { id: 'xastro', a: 'xASTRO', b: null, sector: 'single', kind: 'single', venue: 'Eris', type: null, crown: false, pair: null },
];

export const OUTER = [
  { id: 'out-ampluna-usdc-inj', a: 'ampLUNA', b: 'USDC.inj', sector: null, kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: true, outer: true, pair: 'terra1dqlk6vtuuqdyq2ua8v7yg86dha9kvwsdan73f5y6hnsnmwhmn4hs2wf6nt' },
  { id: 'out-ampluna-arbluna', a: 'ampLUNA', b: 'arbLUNA', sector: null, kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, outer: true, pair: 'terra19h78tjeywars6afflsup5er8qm7kl5d8ukednnfxcc2vwhzyf2vsspynjy' },
  { id: 'out-luna-usdc-noble', a: 'LUNA', b: 'USDC.noble', sector: null, kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, outer: true, pair: 'terra1v3lqxl0eyte9x3nhdgcj8hwvjq76aupnnzz0yll8mxs5cckc29pqvg2scu' },
  { id: 'out-usdc-noble-usdt', a: 'USDC.noble', b: 'USDT', sector: null, kind: 'pair', venue: 'Astroport', type: 'stable', crown: false, outer: true, pair: 'terra1dnssvse0fqw4d4gqc8kvchfud5r6e8cr7w9cdpervhl2pgr2eecquujpg6' },
  { id: 'out-luna-usdc-axl', a: 'LUNA', b: 'USDC.axl', sector: null, kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, outer: true, pair: 'terra13cw46g72kwtgln0540j9cqa79ham5k86jlx34e2pqukww6v0v3yseakged' },
  { id: 'out-usdc-axl-usdt-axl', a: 'USDC.axl', b: 'USDT.axl', sector: null, kind: 'pair', venue: 'Astroport', type: 'stable', crown: false, outer: true, pair: 'terra1ygn5h8v8rm0v8y57j3mtu3mjr2ywu9utj6jch6e0ys2fc2pkyddqekwrew' },
  { id: 'out-astro-cw20-usdc-axl', a: 'ASTRO.cw20', b: 'USDC.axl', sector: null, kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, outer: true, pair: 'terra1tm20pwpzwyyvyadu4v488hrg59nhu9v2l8v7k67nhccam4aagczsg0pzzr' },
  { id: 'out-usdc-noble-eure', a: 'USDC.noble', b: 'EURe', sector: null, kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, outer: true, pair: 'terra1ys7edvw89krf47n4zsz4c4m9das7ppltjtfv2epw85thqpvl6hhqn55m6y' },
  { id: 'out-usdc-noble-solid', a: 'USDC.noble', b: 'SOLID', sector: null, kind: 'pair', venue: 'Astroport', type: 'xyk', crown: false, outer: true, pair: 'terra1fwjxdjpl98shj20l4swlen9hyu4lhvekrvqkqn393lzzghmsn2wqjdnvpu' },
  { id: 'out-luna-lunax', a: 'LUNA', b: 'LunaX', sector: null, kind: 'pair', venue: 'Astroport', type: 'stable', crown: false, outer: true, pair: 'terra1mpj7j25fw5a0q5vfasvsvdp6xytaqxh006lh6f5zpwxvadem9hwsy6m508' },
  { id: 'out-vkr-usdc-axl', a: 'VKR', b: 'USDC.axl', sector: null, kind: 'pair', venue: 'Astroport', type: 'xyk', crown: false, outer: true, pair: 'terra1alzkrc6hkvs8g5a064cukfxnv0jj4l3l8vhgfypfxvysk78v6dgqsymgmv' },
  { id: 'out-atom-datom', a: 'ATOM', b: 'dATOM', sector: null, kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, outer: true, pair: 'terra1a0h6vrzkztjystg8sd949qyrc6mw9gzxk2870cr2mukg53uzgvqs46qul9' },
  { id: 'out-amproar-roar', a: 'ampROAR', b: 'ROAR', sector: null, kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, outer: true, pair: 'terra1tkj3j48d0xrh932szzsap3w8htfv3gmj2zld06an2kp90xzq5kzqvtjwfl' },
  { id: 'out-astro-usdc-axl', a: 'ASTRO', b: 'USDC.axl', sector: null, kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, outer: true, pair: 'terra1pcge26n2f7p8cwuk42ehj2mqp52ps5dnssd94655elp0gz97u36se894z8' },
  { id: 'out-stluna-luna', a: 'stLUNA', b: 'LUNA', sector: null, kind: 'pair', venue: 'Astroport', type: 'stable', crown: false, outer: true, pair: 'terra1re0yj0j6e9v2szg7kp02ut6u8jjea586t6pnpq6628wl36fphtpqwt6l7p' },
  { id: 'out-wsteth-weth', a: 'wstETH', b: 'wETH.axl', sector: null, kind: 'pair', venue: 'Astroport', type: 'xyk', crown: false, outer: true, pair: 'terra1yga5eepqnpg77gaj59uqfkm2qtllvpq642cmx5gj5lzjf5v88wzs2srzp7' },
  { id: 'out-deepstate-usdc-inj', a: 'DEEPSTATE', b: 'USDC.inj', sector: null, kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, outer: true, pair: 'terra1pxcldpxzftuzwgj8pa98dh5qfavx5anfekp6ykezpknrgcs927uq0jjpfe' },
  { id: 'out-bluna-luna', a: 'bLUNA', b: 'LUNA', sector: null, kind: 'pair', venue: 'Astroport', type: 'stable', crown: false, outer: true, pair: 'terra1h32epkd72x7st0wk49z35qlpsxf26pw4ydacs8acq6uka7hgshmq7z7vl9' },
  { id: 'out-atom-statom', a: 'ATOM', b: 'stATOM', sector: null, kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, outer: true, pair: 'terra1f9vmtntpjmkyhkxtlc49jcq6cv8rfz0kr06zv6efdtdgae4m9y9qlzm36t' },
  // Added 24 December 2026 from a fresh run of the pair finder.
  { id: 'out-usdc-inj-wbtc-atom', a: 'USDC.inj', b: 'wBTC.atom', sector: null, kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, outer: true, pair: 'terra18kh9wmswjdspz2wrgax9f4m3j5695nk25c7lack3f42d275gkwzsf45tk4' },
  { id: 'out-luna-astro-terra', a: 'LUNA', b: 'ASTRO.terra', sector: null, kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, outer: true, pair: 'terra1f0wgpxj77uafyc83nnlq6gv03mf63sndq38al87eh7x4587u9tysnjy8k4' },
  { id: 'out-luna-paws', a: 'LUNA', b: 'PAWS', sector: null, kind: 'pair', venue: 'Astroport', type: 'xyk', crown: false, outer: true, pair: 'terra1kmgxlh2xtlqj037t4q32aqfchhzq6ypj2060ecwphtvsgatz8pvsn00man' },
  { id: 'out-capa-solid', a: 'CAPA', b: 'SOLID', sector: null, kind: 'pair', venue: 'Astroport', type: 'xyk', crown: false, outer: true, pair: 'terra1g6z93vtttdrwfdtj06ha2nwc6qdxsfy8appge5l5g7wenfzg5mjq8s3r9n' },
  { id: 'out-solid-usdc-axl', a: 'SOLID', b: 'USDC.axl', sector: null, kind: 'pair', venue: 'Astroport', type: 'stable', crown: false, outer: true, pair: 'terra1jd04eztujfgt4z0uyw7lkm0gujs0gpxs6pd5gv8ltt5xccmq3v8sppm7wg' },
  { id: 'out-astro-cw20-xastro', a: 'ASTRO.cw20', b: 'xASTRO', sector: null, kind: 'pair', venue: 'Astroport', type: 'xyk', crown: false, outer: true, pair: 'terra1muhks8yr47lwe370wf65xg5dmyykrawqpkljfm39xhkwhf4r7jps0gwl4l' },
  { id: 'out-luna-astro-cw20', a: 'LUNA', b: 'ASTRO.cw20', sector: null, kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, outer: true, pair: 'terra1vl6vdefwpznm87d8tmcxaqn7mjtqlvyn4a485x6ux54lnusx8eespp0569' },
  { id: 'out-luna-wbtc-axl', a: 'LUNA', b: 'wBTC.axl', sector: null, kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, outer: true, pair: 'terra1afkvgc0mxfqakqlaqpxdgy58n79x4r239q3tucxmrsqvqk7ce3ksnctxfu' },
  { id: 'out-luna-deepstate', a: 'LUNA', b: 'DEEPSTATE', sector: null, kind: 'pair', venue: 'Astroport', type: 'concentrated', crown: false, outer: true, pair: 'terra10d6n08rxjyv4tjw37set48czzj766zkrc3lpl5gd9qhqv7pdc7zs8lq77c' },
  // Added 24 December 2026 from an audit of the first five exchange factories: every other pool then
  // holding $50 or more. A pool pairing LUNA with a token that calls itself USDT is left out.
  { id: 'out-terraswap-usdc-axl-usdt-axl', a: 'USDC.axl', b: 'USDT.axl', sector: null, kind: 'pair', venue: 'Terraswap', type: 'xyk', crown: false, outer: true, pair: 'terra1req03gy0eyeeg9e7nwjyn0pct6hdqtphy837j784492l4hcsh0vqx2n8az' },
  { id: 'out-terraswap-luna-usdc-axl', a: 'LUNA', b: 'USDC.axl', sector: null, kind: 'pair', venue: 'Terraswap', type: 'xyk', crown: false, outer: true, pair: 'terra1zrs8p04zctj0a0f9azakwwennrqfrkh3l6zkttz9x89e7vehjzmqzg8v7n' },
  { id: 'out-terraswap-luna-usdt-axl', a: 'LUNA', b: 'USDT.axl', sector: null, kind: 'pair', venue: 'Terraswap', type: 'xyk', crown: false, outer: true, pair: 'terra1u3wd9gu7weezw6vwfaaa4q589zjlazg6wt6gyer3lc42tgqrpggqv90c2c' },
  { id: 'out-phoenix-usdc-axl-usdt-axl', a: 'USDC.axl', b: 'USDT.axl', sector: null, kind: 'pair', venue: 'Phoenix', type: 'stable', crown: false, outer: true, pair: 'terra1dm2jkvxqwgnez8llnut46837ky29rvzxy9kl69kqh30r78qdj8rs4rksl8' },
  { id: 'out-terraswap-luna-ampluna', a: 'LUNA', b: 'ampLUNA', sector: null, kind: 'pair', venue: 'Terraswap', type: 'xyk', crown: false, outer: true, pair: 'terra1ccxwgew8aup6fysd7eafjzjz6hw89n40h273sgu3pl4lxrajnk5st2hvfh' },
  { id: 'out-ura-luna-usdc-axl', a: 'LUNA', b: 'USDC.axl', sector: null, kind: 'pair', venue: 'Ura', type: null, crown: false, outer: true, pair: 'terra16h3ygvm2te22q5a5nntd9u5yk0mextd7tlvxq8hw3ryyc3ps30dq4l5xhw' },
  { id: 'out-skeletonswap-whale-roar', a: 'WHALE', b: 'ROAR', sector: null, kind: 'pair', venue: 'SkeletonSwap', type: 'xyk', crown: false, outer: true, pair: 'terra1g8clplgv3ah405qjrf9yhkgur9zqlqayt8ftrvkuzsm5am7pr9ls7s26rx' },
  { id: 'out-phoenix-lunax-usdc-axl', a: 'LunaX', b: 'USDC.axl', sector: null, kind: 'pair', venue: 'Phoenix', type: 'xyk', crown: false, outer: true, pair: 'terra1728806n8mgr3n25dwhnmlvgvkfqv9pfnjsqtdzqzk8xpr4h4rnnsttthnw' },
  { id: 'out-terraswap-luna-lunax', a: 'LUNA', b: 'LunaX', sector: null, kind: 'pair', venue: 'Terraswap', type: 'xyk', crown: false, outer: true, pair: 'terra1h3wqh8fdsd8rr6rlz3yfp9sm8849wrec8vqsmkwksx0ndkqaxkjqellq28' },
  { id: 'out-skeletonswap-whale-usdc-axl', a: 'WHALE', b: 'USDC.axl', sector: null, kind: 'pair', venue: 'SkeletonSwap', type: 'xyk', crown: false, outer: true, pair: 'terra1qdu4g5zxxtmwsd95v8vjslq5874nkcull7ejycm0gy2v7p5qc67qenkf8t' },
  { id: 'out-phoenix-luna-usdc-axl', a: 'LUNA', b: 'USDC.axl', sector: null, kind: 'pair', venue: 'Phoenix', type: 'xyk', crown: false, outer: true, pair: 'terra190alph3r79rm2ypefamglwk53ln2qr3ud09sa3mnxexxf0p8xv3qzume3r' },
  { id: 'out-ura-usdc-axl-solid', a: 'USDC.axl', b: 'SOLID', sector: null, kind: 'pair', venue: 'Ura', type: null, crown: false, outer: true, pair: 'terra1kdguryq2dtdhwsu4l93pkmc8uwj8l9d2s9gyrkwh3nkpgj663p6s0zc3ym' },
  { id: 'out-terraswap-luna-steak', a: 'LUNA', b: 'STEAK', sector: null, kind: 'pair', venue: 'Terraswap', type: 'xyk', crown: false, outer: true, pair: 'terra1zdpq84j8ex29wz9tmygqtftplrw87x8wmuyfh0rsy60uq7nadtsq5pjr7y' },
  { id: 'out-astroport-luna-gugu', a: 'LUNA', b: 'GUGU', sector: null, kind: 'pair', venue: 'Astroport', type: 'xyk', crown: false, outer: true, pair: 'terra1f5jc62slp4phq297z3w3n39juw65u3hyz39qdn2xtehyk46taz3sr7zdl6' },
  { id: 'out-astroport-luna-cluna', a: 'LUNA', b: 'CLUNA', sector: null, kind: 'pair', venue: 'Astroport', type: 'stable', crown: false, outer: true, pair: 'terra1pxm9qtnrchzy90d99clpa0rkx8fyztlc67wt5t999pc8yvsrx90snpfe4v' },
  { id: 'out-phoenix-luna-lunax', a: 'LUNA', b: 'LunaX', sector: null, kind: 'pair', venue: 'Phoenix', type: 'stable', crown: false, outer: true, pair: 'terra1z7705t2p5p6rel93fd7zrsh8a4luxyxz88a4zkmlctwf38yh520qt949n8' },
  { id: 'out-phoenix-luna-usdt-axl', a: 'LUNA', b: 'USDT.axl', sector: null, kind: 'pair', venue: 'Phoenix', type: 'xyk', crown: false, outer: true, pair: 'terra1gwnwqdwz7taadacdw45q7kwz3q7h0hfrc4f3xpxas4j869tqexxsxze6gz' },
  { id: 'out-ura-luna-capa', a: 'LUNA', b: 'CAPA', sector: null, kind: 'pair', venue: 'Ura', type: null, crown: false, outer: true, pair: 'terra1795h3w5y0zkxengytp44gr2k89ttw34v2htd47fe8n6znan3ks2qeydp9w' },
  { id: 'out-astroport-wbtc-axl-roar', a: 'wBTC.axl', b: 'ROAR', sector: null, kind: 'pair', venue: 'Astroport', type: 'xyk', crown: false, outer: true, pair: 'terra1rfcczwce94eg4vhgdqxxu3tm36krlkml5jqduky6ht07czzlw7aql7686y' },
  { id: 'out-skeletonswap-luna-usdc-axl', a: 'LUNA', b: 'USDC.axl', sector: null, kind: 'pair', venue: 'SkeletonSwap', type: 'xyk', crown: false, outer: true, pair: 'terra1ck8nkz35sa8mmqez3lqrm77vh36n2gd2f0dxjde4uemkwsjt22pqgk49zj' },
  { id: 'out-astroport-luna-drogo', a: 'LUNA', b: 'DROGO', sector: null, kind: 'pair', venue: 'Astroport', type: 'xyk', crown: false, outer: true, pair: 'terra1syndrvvxshz3getn4r732ywqruf985v20rgl8qe3qy8cdeyt6fqsqlsxja' },
  { id: 'out-astroport-lat-solid', a: 'LAT', b: 'SOLID', sector: null, kind: 'pair', venue: 'Astroport', type: 'xyk', crown: false, outer: true, pair: 'terra1wx8zx5plpmpf00u4mavlt8s04x473rc0drrgc6ym6x5cf8dxy0lqd7gt5d' },
  { id: 'out-ura-luna-wbtc-axl', a: 'LUNA', b: 'wBTC.axl', sector: null, kind: 'pair', venue: 'Ura', type: null, crown: false, outer: true, pair: 'terra1cwa85gvdgvcht24w6uk08wgmh7cnty7vxa8sxgdn9qyzae8yhppqxk6r8j' },
  { id: 'out-ura-luna-ura', a: 'LUNA', b: 'URA', sector: null, kind: 'pair', venue: 'Ura', type: null, crown: false, outer: true, pair: 'terra1vp74rtfcnx0gvugr7vfk4q2jqgumkvzhged8kssvn4zdd2mntlxs0sam3h' },
  { id: 'out-astroport-astro-cw20-cluck', a: 'ASTRO.cw20', b: 'cluck', sector: null, kind: 'pair', venue: 'Astroport', type: 'xyk', crown: false, outer: true, pair: 'terra1t63z46cuvvfnx4l6t7wegm4zn0cvs79htlf72ghy32m9x2tvtwtq36884d' },
  { id: 'out-astroport-luna-xastro', a: 'LUNA', b: 'xASTRO', sector: null, kind: 'pair', venue: 'Astroport', type: 'xyk', crown: false, outer: true, pair: 'terra10xergcw3a994882ra9gpefjwc9wupzpvdck8cemxgc5p6cg5scvqgjkuax' },
  { id: 'out-ura-luna-dydx', a: 'LUNA', b: 'DYDX', sector: null, kind: 'pair', venue: 'Ura', type: null, crown: false, outer: true, pair: 'terra18rzk48m5zxu8ewwemla4w76aczlzhmc55hmrvslzqr38g7tyxjns5tgc2h' },
  { id: 'out-astroport-bmos-usdc-axl', a: 'BMOS', b: 'USDC.axl', sector: null, kind: 'pair', venue: 'Astroport', type: 'xyk', crown: false, outer: true, pair: 'terra1er4zgsgv6uj5gqw8y3630pyfar4ctgmetv34ak90n0adqcpv0gwsxlj37l' },
  // Added 24 December 2026 from a sweep of the chain itself, for pools no exchange list has.
  { id: 'out-dungeon-luna-usdc-inj', a: 'LUNA', b: 'USDC.inj', sector: null, kind: 'pair', venue: 'Dungeon DEX', type: 'xyk', crown: false, outer: true, pair: 'terra1ynnns4ud3h3zej73zw543h33v5zjtk92xu4vel3302menlf2rkmstrv0hl' },
  { id: 'out-dungeon-luna-dgn', a: 'LUNA', b: 'DGN', sector: null, kind: 'pair', venue: 'Dungeon DEX', type: 'xyk', crown: false, outer: true, pair: 'terra1ey65p5w3au0sac7exdssnu4vpd54lnsjlndgqmlygpqa0fsypujsccmtdx' },
  { id: 'out-estima-luna-usdc-inj', a: 'LUNA', b: 'USDC.inj', sector: null, kind: 'pair', venue: 'Estima', type: 'concentrated', crown: false, outer: true, pair: 'terra1f03ez5xqxw2salkv4zjcmkqecasllz5eg8lxe7jn6grqg9sq65dqvyzrsd' },
  { id: 'out-estima-paxg-wbtc-atom', a: 'PAXG', b: 'wBTC.atom', sector: null, kind: 'pair', venue: 'Estima', type: 'concentrated', crown: false, outer: true, pair: 'terra1fnfrnw2fk6er4vrvty5wsxlqfh9gde989sh86fhc6667eu50r76qwy67jx' },
  { id: 'out-estima-luna-roar', a: 'LUNA', b: 'ROAR', sector: null, kind: 'pair', venue: 'Estima', type: 'concentrated', crown: false, outer: true, pair: 'terra1tfpenyqss4vjsrye5puu997cllkvq6nuq278z0crhndh4s9xs3jq3eundk' },
  { id: 'out-estima-roar-amproar', a: 'ROAR', b: 'ampROAR', sector: null, kind: 'pair', venue: 'Estima', type: 'concentrated', crown: false, outer: true, pair: 'terra1s3ewx9eftqxct9tgltcppa43y9z9dslsrse573wz9mpz008fs9ys7p7qly' },
  { id: 'out-estima-luna-ampluna', a: 'LUNA', b: 'ampLUNA', sector: null, kind: 'pair', venue: 'Estima', type: 'concentrated', crown: false, outer: true, pair: 'terra1nd39xz7g3rm5jf4aa6rw7uqw7urk6wxxwhyc6hfwsa2fp03swv4q4n5jpd' },
  { id: 'out-usdc-transmuter', a: 'USDC.inj', b: 'USDC.noble', sector: null, kind: 'pair', venue: 'Astroport', type: 'transmuter', crown: false, outer: true, pair: 'terra1p3sea2vjewtr9ap4hv7nc75k5jc852ftf0w5u06wsk420y5urc9s9xtxdj' },
];

// The short list: what a first-time visitor sees before choosing to see everything.
// STARS are shown from the first moment, before any data arrives: the pools the Alliance
// itself promotes (Phoenix's weekly "top APRs" post), the gold pools, ROAR, and DEEPSTATE.
// Once data is in, the chart adds the Alliance's largest and highest-yielding pools by
// itself, so the list keeps up from week to week (see featuredIds in model.js).
// PINNED names tokens whose pools are always on the short list: `alliance` tokens only
// when the pool is in the Alliance, `anywhere` tokens wherever the pool is.
export const STARS = ['luna-solid', 'luna-fuel', 'luna-astro', 'luna-eure', 'luna-usdt', 'luna-roar', 'luna-paxg', 'paxg-wbtc-atom', 'xastro', 'out-deepstate-usdc-inj'];
export const PINNED = { alliance: ['PAXG', 'ROAR', 'xASTRO'], anywhere: ['DEEPSTATE'] };
for (const p of [...ALLIANCE, ...OUTER]) p.star = STARS.includes(p.id);

export const POOLS = [...ALLIANCE, ...OUTER];
