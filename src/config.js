// Chain endpoints and known addresses. Nothing here is secret: the site only reads.

// Public REST endpoints for phoenix-1, tried in order. The first one that answers is reused.
export const LCD_ENDPOINTS = [
  'https://terra-rest.publicnode.com',
  'https://terra-api.polkachu.com',
];

// Public RPC endpoints. Used only by the contract probe: unlike REST, RPC returns a
// contract's rejection message in a normal response the browser is allowed to read.
export const RPC_ENDPOINTS = [
  'https://terra-rpc.publicnode.com',
  'https://terra-rpc.polkachu.com',
];

// Every exchange with a pool factory on phoenix-1. The first five are on DefiLlama's list of
// Cosmos exchanges; Dungeon DEX and Estima are not, and were found by reading the chain.
// SkeletonSwap trades through the White Whale contracts. The pair finder reads all of them.
export const FACTORIES = {
  Astroport: 'terra14x9fr055x5hvr48hzy2t4q7kvjvfttsvxusa4xsdcy702mnzsvuqprer8r',
  SkeletonSwap: 'terra1f4cr4sr5eulp3f2us8unu6qv8a5rhjltqsg7ujjx6f2mrlqh923sljwhn3',
  Terraswap: 'terra1466nf3zuxpya8q9emxukd7vftaf6h4psr0a07srl5zw74zh84yjqxl5qul',
  Phoenix: 'terra1pewdsxywmwurekjwrgvjvxvv0dv2pf8xtdl9ykfce2z0q3gf0k3qr8nezy',
  Ura: 'terra1jy84vk4gykw76hr4lydmkz55rzsfsk4v0nn4qjjzkpt00vvstrxqytlgjq',
  'Dungeon DEX': 'terra1fdmuetmu6mn832y9vd95pfdp7shtc62fjcj9pwd9g0uall2h2f2q8nd4y5',
};
// Estima's contracts speak their own language: its factory answers { pools: {} }, and a pool
// has no { pool: {} } query, so its reserves are read as the balances the contract holds.
export const ESTIMA_FACTORY = 'terra1vvpxh6ags8ejp8wdah8jm8uwlckktmkkjyvva74yu8yefaza0uyqsdaygq';
// Astroport factory on phoenix-1 (from docs.astroport.fi).
export const ASTROPORT_FACTORY = 'terra14x9fr055x5hvr48hzy2t4q7kvjvfttsvxusa4xsdcy702mnzsvuqprer8r';

// Staked tokens whose own contract reports what one is worth when redeemed, in LUNA unless
// `of` names another token. Redeeming takes weeks, so pools usually pay a little less: this
// rate prices a token only until its pools have been asked for a quote.
//   ampLUNA: Eris staking hub (addresses from the official Eris contracts-terra README)
//   arbLUNA: Eris arb vault; bLUNA: BackBone Labs hub; ampROAR and ampCAPA: Eris hubs
//   (addresses from DefiLlama's Eris and BackBone Labs adapters)
// All answer { state: {} } with an `exchange_rate`.
export const AMPLUNA_TOKEN = 'terra1ecgazyd0waaj3g7l9cmy5gulhxkps2gmxu9ghducvuypjq68mq2s5lvsct';
export const RATE_SOURCES = [
  { token: AMPLUNA_TOKEN, contract: 'terra10788fkzah89xrdm27zkj5yvhj9x3494lxawzm5qq3vvxcqz2yzaqyd3enk' },
  { token: 'terra1se7rvuerys4kd2snt6vqswh9wugu49vhyzls8ymc02wl37g2p2ms5yz490', contract: 'terra1r9gls56glvuc4jedsvc3uwh6vj95mqm9efc7hnweqxa2nlme5cyqxygy5m' },
  { token: 'terra17aj4ty4sz4yhgm08na8drc0v03v2jwr3waxcqrwhajj729zhl7zqnpc0ml', contract: 'terra1l2nd99yze5fszmhl5svyh5fky9wm4nz4etlgnztfu4e8809gd52q04n3ea' },
  { token: 'factory/terra1vklefn7n6cchn0u962w3gaszr4vf52wjvd4y95t2sydwpmpdtszsqvk9wy/ampROAR', contract: 'terra1vklefn7n6cchn0u962w3gaszr4vf52wjvd4y95t2sydwpmpdtszsqvk9wy', of: 'terra1lxx40s29qvkrcj8fsa3yzyehy7w50umdvvnls2r830rys6lu2zns63eelv' },
  { token: 'factory/terra186rpfczl7l2kugdsqqedegl4es4hp624phfc7ddy8my02a4e8lgq5rlx7y/ampCAPA', contract: 'terra186rpfczl7l2kugdsqqedegl4es4hp624phfc7ddy8my02a4e8lgq5rlx7y', of: 'terra1t4p3u8khpd7f8qzurwyafxt648dya6mp6vur3vaapswt6m24gkuqrfdhar' },
];

// Liquidity Alliance contracts, as listed by Eris's own registry (global-config,
// terra1hwxg6s732eparz3ys7sa4t5f64ngpd2w8syrca6z7ckv3fs9uqnsvrpcqa, query all_addresses).
// The chart reads the gauge (what is in the Alliance, and each asset's share of the votes)
// and the four staking contracts (how much of each asset is staked).
export const ERIS_GAUGE = 'terra1hfksrhchkmsj4qdq33wkksrslnfles6y2l77fmmzeep0xmq24l2smsd3lj';
export const ERIS_STAKING = {
  stable: 'terra1v399cx9drllm70wxfsgvfe694tdsd9x96p9ha36w7muffe4znlusqswspq',
  project: 'terra1awq6t7jfakg9wfjn40fk3wzwmd57mvrqtt3a39z9rmet7wdjj3ysgw3lpa',
  bluechip: 'terra14mmvqn0kthw6sre75vku263lafn5655mkjdejqjedjga4cw0qx2qlf4arv',
  single: 'terra1qdz5qgafx88kp5mf6m2tah8742g4u5g2cek0m3jrgssexexk7g4qw6e23k',
};

// The bribe manager lists the voter incentives on offer for each asset (Tribute).
// The voting escrow holds every lock and reports the total voting power.
export const ERIS_BRIBES = 'terra1tuuwm8yrj54qeg0c8xu00aha9ryatyhtczq8qq2q8tntuw0auzas9037wh';
export const ERIS_ESCROW = 'terra1uqhj8agyeaz8fu6mdggfuwr3lp32jlrx5hqag4jxexde92rzkamq3l62zg';

// One connector per gauge. Each owns an Alliance token (factory/<connector>/vt), stakes it
// with validators, and turns the LUNA it earns into the rewards that gauge's stakers
// receive. The chain's Alliance module sets how much each of those tokens earns, which is
// what the Yield estimate is built from.
export const ERIS_CONNECTORS = {
  stable: 'terra1ym2495f63mdx63tu96085x2vf3xpy9z9k5urxwhvmf9jldm99q5qr4q6n8',
  project: 'terra1x8v9fujf3c78q2we23x0vgzmxgtt0hgvuvfsxy4w3ar9kcua4c6qqcnhyh',
  bluechip: 'terra16l43xt2uq09yvz4axg73n8rtm0qte9lremdwm6ph0e35r2jnm43qnl8h53',
  single: 'terra1u72y7gppxrsncctvgfyqduv3md6pgq77pqhz9rxgwl3dqgye00cq7vmf8u',
};

// What the probe on /discover reads: the connectors, and the chain's own figures.
export const ERIS_CONTRACTS = Object.fromEntries(Object.entries(ERIS_CONNECTORS).map(([gauge, addr]) => [gauge + '-connector', addr]));
export const PROBE_PATHS = [
  '/terra/alliances',
  '/terra/alliances/params',
  '/cosmos/mint/v1beta1/annual_provisions',
  '/cosmos/mint/v1beta1/inflation',
  '/cosmos/staking/v1beta1/pool',
  '/cosmos/distribution/v1beta1/params',
];

// Where the two action buttons send people until in-site actions exist.
export const ERIS_LIQUIDITY_HUB = 'https://www.erisprotocol.com/terra/liquidity-hub';

// Tokens named without asking the chain, by denom. Names follow the Eris Liquidity Hub.
// Decimals for bridged tokens follow the token's home chain. FUEL's are assumed.
const ibc = (hash) => 'ibc/' + hash;
export const USDC_INJ = ibc('E8481AD838C31D4FC12A504B10F9B4E2F830F8818D2735C2FFC707579B5FA60B');
export const KNOWN_ASSETS = {
  uluna: { symbol: 'LUNA', decimals: 6 },
  [USDC_INJ]: { symbol: 'USDC.inj', decimals: 6 },
  [ibc('2C962DAB9F57FE0921435426AE75196009FAA1981BF86991203C8411F8980FDB')]: { symbol: 'USDC.noble', decimals: 6 },
  [ibc('B3504E092456BA618CC28AC671A71FB08C6CA0FD0BE7C8A5B5A3E2DD933CC9E4')]: { symbol: 'USDC.axl', decimals: 6 },
  [ibc('9B19062D46CAB50361CE9B0A3E6D0A7A53AC9E7CB361F32A73CC733144A9A9E5')]: { symbol: 'USDT', decimals: 6 },
  [ibc('CBF67A2BCF6CAE343FDF251E510C8E18C361FC02B23430C121116E0811835DEF')]: { symbol: 'USDT.axl', decimals: 6 },
  [ibc('8D52B251B447B7160421ACFBD50F6B0ABE5F98D2C404B03701130F12044439A1')]: { symbol: 'EURe', decimals: 6 },
  [ibc('27394FB092D2ECCD56123C74F36E4C1F926001CEADA9CA97EA622B25F41E5EB2')]: { symbol: 'ATOM', decimals: 6 },
  [ibc('223FF539430381ADAB3A66AC4822E253C3F845E9841F17FEEC207B3AA9F8D915')]: { symbol: 'dATOM', decimals: 6 },
  [ibc('FD9DBF0DB4D301313195159303811FD2FD72185C4B11A51659EFCD49D7FF1228')]: { symbol: 'stATOM', decimals: 6 },
  [ibc('25BC59386BB65725F735EFC0C369BB717AA8B5DAD846EAF9CBF5D0F18F207211')]: { symbol: 'INJ', decimals: 18 },
  [ibc('0EF5630576C66968EF0787868CF09FD866FAD131BC148D24A148358A85F0EB62')]: { symbol: 'PAXG', decimals: 18 },
  [ibc('88386AC48152D48B34B082648DF836F975506F0B57DBBFC10A54213B1BF484CB')]: { symbol: 'wBTC.atom', decimals: 8 },
  [ibc('05D299885B07905B6886F554B39346EA6761246076A1120B1950049B92B922DD')]: { symbol: 'wBTC.axl', decimals: 8 },
  [ibc('4B44179AC2F0BEE50C16A673B3B886398988692885B2848A1C8AEF27148B3961')]: { symbol: 'FUEL', decimals: 6 },
  [ibc('8D8A7F7253615E5F76CB6252A1E1BD921D5EDB7BBAAF8913FB1C77FF125D9995')]: { symbol: 'ASTRO', decimals: 6 },
  [ibc('08095CEDEA29977C9DD0CE9A48329FDA622C183359D5F90CF04CC4FF80CBE431')]: { symbol: 'stLUNA', decimals: 6 },
  [ibc('A356EC90DC3AE43D485514DA7260EDC7ABB5CFAA0654CE2524C739392975AD3C')]: { symbol: 'wstETH', decimals: 18 },
  [ibc('BC8A77AFBD872FDC32A348D3FB10CC09277C266CFE52081DE341C7EC6752E674')]: { symbol: 'wETH.axl', decimals: 18 },
  [ibc('CF57A83CED6CEC7D706631B5DC53ABC21B7EDA7DF7490732B4361E6D5DD19C73')]: { symbol: 'wBTC.osmo', decimals: 8 },
  [ibc('36A02FFC4E74DF4F64305130C3DFA1B06BEAC775648927AA44467C76A77AB8DB')]: { symbol: 'WHALE', decimals: 6 },
  [ibc('B3F639855EE7478750CC8F82072307ED6E131A8EFF20345E1D136B50C4E5EC36')]: { symbol: 'ampWHALE', decimals: 6 },
  [ibc('517E13F14A1245D4DE8CF467ADD4DA0058974CDCC880FA6AE536DBCA1D16D84E')]: { symbol: 'boneWHALE', decimals: 6 },
  [ibc('792AAE6279F4709F66068E29A79E6F16BBC0A9B93561A91FC040606793E62D6B')]: { symbol: 'SWTH', decimals: 8 },
  [ibc('0E90026619DD296AD4EF9546396F292B465BAB6B5BE00ABD6162AA1CE8E68098')]: { symbol: 'rSWTH', decimals: 8 },
  [ibc('65B3EB6263482979FD7A80E3FFB9D0C85CFBF6DB63EB8DDE918B2984A40CEAB6')]: { symbol: 'xASTRO.ntrn', decimals: 6 },
  [ibc('1319C6B38CA613C89D78C2D1461B305038B1085F6855E8CD276FE3F7C9600B4C')]: { symbol: 'wBNB.axl', decimals: 18 },
  [ibc('21F3876A6F5A1A1231768FE8A065C04B5C728632B9B8BA8CA418829E0214D8EE')]: { symbol: 'DYDX', decimals: 18 },
  [ibc('270398C40C6107EB5F50956901EDC7463BDCB4C4BCA548722DB55ACE4545AEFE')]: { symbol: 'DGN', decimals: 6 },
};

// Display names for contract tokens whose own symbol clashes with a newer token.
export const RENAMED = {
  terra1nsuqsk6kh58ulczatwev87ttq2z6r3pusulg9r24mfj2fvtzd4uq3exn26: 'ASTRO.cw20',
};

// Tokens treated as the same price for valuing pools. Once one is priced, all are.
export const PEGS = [
  [
    USDC_INJ,
    ibc('2C962DAB9F57FE0921435426AE75196009FAA1981BF86991203C8411F8980FDB'),
    ibc('B3504E092456BA618CC28AC671A71FB08C6CA0FD0BE7C8A5B5A3E2DD933CC9E4'),
    ibc('9B19062D46CAB50361CE9B0A3E6D0A7A53AC9E7CB361F32A73CC733144A9A9E5'),
    ibc('CBF67A2BCF6CAE343FDF251E510C8E18C361FC02B23430C121116E0811835DEF'),
  ],
];

// Dollar figures come from the chain itself: one USDC.inj is taken as one dollar.
// This endpoint is only a fallback if no USDC pool can be read.
export const LUNA_PRICE_URL = 'https://api.coingecko.com/api/v3/simple/price?ids=terra-luna-2&vs_currencies=usd';
