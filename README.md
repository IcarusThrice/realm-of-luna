# Realm of Luna

A 3D map of Terra. Every coin is one planet, LUNA is the Moon, and the pools that trade two coins are the gold lanes between them. Five ringed planets are places: the forum, validators, exchanges, apps and NFTs. Click a planet to go in, or fly a small ship there.

The site is read-only. It never asks for a wallet and never builds a transaction.

## What is live

| Part | Where it comes from |
|---|---|
| Pools, reserves, prices | Read from each pool on every load. Prices start from native LUNA; one USDC.inj is taken as one dollar. ampLUNA and arbLUNA use the rate their Eris contracts report. Each pool is then asked what a small trade would really pay |
| One planet per coin | `src/worlds.js` groups every version of a coin (USDC over three bridges, ATOM and its staked forms) by token address, never by name, so a look-alike cannot join the real planet. A token the project has not named gets its own planet once it has $500 in pools |
| Alliance stakes | Read from the four Eris staking contracts. On 24 December 2026 the gauge contract listed no votes at all, so the list of Alliance pools is then taken from the staking contracts, and votes and yearly rewards are shown as not recorded |
| Validators | Every active validator, by stake |
| Votes | Proposals in voting or waiting for a deposit, with the tally so far |
| Forum | The newest topics on forum.phoenix.money, through `functions/api/forum.js`. The forum does not allow reads from other sites, so this Cloudflare Pages Function asks for the page. If it cannot be reached, a dated copy in `src/forum-copy.js` is shown and labelled |
| Outside prices | DefiLlama, for comparison only |
| Apps, exchanges, NFTs | A hand-kept list in `src/worlds.js`, with the date its links were checked |

Every planet has its own address, such as `/#usdc` or `/#forum`.

## Flying

"Fly the ship" is optional; every planet is also one click away. Arrows or WASD steer, Shift boosts, Space fires, P is autopilot, N picks the next stop, M is sound, Esc goes back. On a phone, drag to steer.

- Lanes push the ship along, harder the deeper their pools are.
- Planets pull the ship in, harder the more money their coin has in pools.
- Rocks drift in the dust belt before the outer planets. Four strikes and the ship is towed back to LUNA.
- The kraken (`src/kraken.js`) circles the dust belt. Close by, it wakes and grabs at the ship. Ten hits win it over: then it swims alongside and crushes rocks, and it remembers the visitor next time. It leaves ships on autopilot alone.
- Green gems sit on the lanes of up to six pools whose price is out of line with the rest. Flying through one names the pool and the gap.
- Landing opens the planet's page and adds a stamp, kept in the visitor's browser.

Stardust and stamps are only for fun. They have no value and never touch the chain.

## Run it

There is no build step. Serve the folder over HTTP (ES modules do not load from `file://`):

```
npm run serve
```

Then open http://localhost:8080. The forum list needs Cloudflare, so a local copy shows the dated one.

## Deploy

Any static host works. On Cloudflare Pages: connect this repo, leave the build command empty, and set the output directory to `/`.

## Add pools

Open `/discover` on the deployed site (or run `npm run discover`). It lists every pair on the exchange factories in `FACTORIES` (`src/config.js`) with its reserves, deepest first, and says which are missing from the built-in list. (`npm run discover` covers Astroport only.) Add an entry to `ALLIANCE` or `OUTER` in `src/realm.js` with the pair address and pool type. Name any new bridged token in `KNOWN_ASSETS` in `src/config.js`, or a contract token in `src/logos.js`, then add it to a planet in `PLANETS` in `src/worlds.js`.

## Layout

- `index.html`, `styles.css`: the page
- `src/realm.js`: the curated pools, Alliance groups and token colours
- `src/worlds.js`: planets, places, lanes, app links
- `src/main.js`: the panel and everything it shows
- `src/flight.js`: the ship
- `src/kraken.js`: the kraken
- `functions/api/forum.js`: the forum feed
- `src/config.js`: chain endpoints and known addresses
- `src/chain.js`: read-only chain queries (browser and Node)
- `src/model.js`: pricing, sizing and placement, with tests in `test/`
- `src/scene.js`: the three.js chart
- `src/space.js`: the sky, stars, Moon surface and planet glow
- `src/tokens.js`: a one-line description of each token
- `src/logos.js`, `assets/tokens/`: which logo belongs to which token, and the files
- `scripts/discover.mjs`: lists Astroport pairs

```
npm test
```

## Logos

The files in `assets/tokens/` are each project's own mark, taken from the [Cosmos chain registry](https://github.com/cosmos/chain-registry) and resized to 256 px. They remain the property of their projects and are used here only to identify the tokens. To change how a token looks, replace its file. To add one, add a 256 px square PNG and a line in `src/logos.js`.

## How the numbers are checked

Last full audit: 24 December 2026.

- Every pool on seven exchange factories was read. Exchange lists elsewhere miss new ones, so the chain was also swept for unlisted factories, pool tokens, and contracts holding stablecoins, bitcoin or gold. That is how Dungeon DEX, Estima and a $100K USDC swap pool were found. The map lists each one holding $50 or more, plus everything in the Alliance.
- Reserves come from each pool contract. For 47 pools they were compared with the balances the contracts really hold, and all matched.
- Bridged tokens in `KNOWN_ASSETS` were traced to their home chain, and none has more in pools than exists on Terra.
- A price is what the deepest pool pays for a small trade. A staked token also shows what its own contract redeems it for.
- A pool in two gauges counts once.
