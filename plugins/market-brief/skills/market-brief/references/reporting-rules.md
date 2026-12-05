# Reporting rules (Solana and Robinhood)

These rules are self-contained: they carry over the author's earlier Market Brief reporting agreement, updated with the decisions of 16 October 2026. Changing a filter, budget or exclusion requires an explicit request from the user.

## Discovery

- Load only the configured Dexscreener discovery page for each requested scope (`references/config.json`):
  - Solana: `https://dexscreener.com/solana?rankBy=trendingScoreH6&order=desc&minMarketCap=1000000&minAge=72&min24HVol=1000000&profile=1`
  - Robinhood: `https://dexscreener.com/robinhood?rankBy=trendingScoreH6&order=desc&minMarketCap=1000000&minAge=72&min24HVol=250000&profile=1`
- Filters are set per chain and kept until the user changes them:

  | Filter | Solana | Robinhood |
  | --- | --- | --- |
  | Ranking | Trending 6H | Trending 6H |
  | Reported market cap | ≥ $1M | ≥ $1M |
  | Pool age | ≥ 72 h | ≥ 72 h |
  | Pool 24h volume | ≥ $1M | ≥ $250K (lowered from $1M on 16 Oct 2026; Robinhood volume is split across many small pools) |
  | Profile | enabled | enabled |

  Each scope's `filters` in config.json must match its `discoveryUrl`. Changing the URL also starts a new comparison history for that scope.
- Discovery uses a real browser, because the page is behind a Cloudflare challenge for plain HTTP. Never solve, bypass or work around a challenge. If one is shown, that scope's run stops with `discovery blocked`.
- Record what was loaded: the exact URL, page title, filter indicator, observation time, rank-ordered pool slugs and a checksum.
- Discovery older than `discoveryMaxAgeMinutes` (60) is never reused; reload the page instead.

## Identity and aggregation

- A token is chain + contract. Solana mints keep their case; EVM addresses are compared lowercase. Discovery slugs are lowercase and are matched to the API's canonical pair address case-insensitively.
- Deduplicate identical pools, then sum 24h volume and liquidity across the token's distinct qualifying pools. If some pools lack a value, show the partial sum labelled `n/m pools` and sort by it.
- Price, 24h change, market cap and FDV come from the most liquid returned pool. Use FDV, labelled, only when market cap is missing. Valuation conflicts are measured facts: market cap above FDV, FDV spread across pools, and a 24h change spread of 10 points or more. A pool quoted in a non-excluded token with a 24h change of ±10,000% or more fails the quote-pricing check (17 Oct 2026: 7 of 7 MET-quoted pools at about +500,000%).
- A pool counts for its base token only. When the quote token is also a candidate, its record lists the pool under `alsoQuotedIn`, which is not added to its totals.
- Stablecoins, wrapped and native assets, and liquid-staking SOL are excluded as base tokens by exact contract (`references/excluded-base-assets.json`). Pools quoted in them are kept. A lookalike symbol that isn't on the list is flagged, not hidden.
- Display exclusions are exact ids in `<data>/preferences.json`. Hidden rows stay in observations with `hidden: true`.
- Automatic exclusion (requested 17 Oct 2026): when the pool that fails the quote-pricing check is the row's most liquid pool, so its price, market cap and 24h change are unusable, the row is hidden with `hiddenBy: "quotePricing"`. The brief names each such row at the top with the pool count behind it, and the observation keeps the values as reported. When the failing pool is not the main one, the row stays visible and its volume and liquidity are labelled `<QUOTE> pricing?`. A saved preference takes precedence over the automatic hide.
- Automatic exclusion (requested 17 Oct 2026): a row whose summed 24h volume is more than 100× its summed pooled liquidity is hidden with `hiddenBy: "volumeToLiquidity"`, and the brief names it at the top with its ratio. On the 17 Oct scan this hid ORE (146×) and IdleMine (235×). The pricing check applies first, and a saved preference takes precedence over both.
- Filters are re-checked at metric time and failures recorded, but never applied. Differences between scans reflect the discovery page only, not chain-wide flows, launches or delistings.

## Request budget (per run)

| Read | Limit |
| --- | --- |
| Discovery page loads | 1 per scope, plus a 2nd page only if the first shows 100 rows and a next page |
| Dexscreener pair API | ≤ 30 addresses per call, one call at a time, ≤ 10 calls per run, ≤ 2 retries on 429/5xx/timeout |
| Project pages | ≤ 3 per project (main site, docs, GitHub) plus 1 listed X account |
| Chain reads | 1 batched Solana RPC call; 1 Robinhood stock-token registry read |
| Web search | ≤ 1 per row that is still incomplete after the page reads |

`budget.json` in each run records what was used.

## Delivery

- Show every eligible, non-hidden token, sorted by 24h volume descending with missing values last, in pages of 12. Token names link to the row's Dexscreener pair.
- List first: every run delivers the market table without research. Project research and AI commentary run only for the rows the user asks about (`research <symbol>`), or for all rows on `research all`. Rows without research are marked "not researched", never left blank or filled from an earlier run.
- Show the actual discovery and market-data times in Asia/Yerevan. Put material labels next to the affected metric or at the top: unresolved pools, failed requests, blocked discovery.
- Keep three kinds of content apart:
  - Measured facts, generated by the scripts.
  - Project claims, quoted with their source and never marked verified unless a measurement supports them.
  - AI interpretation, labelled as such.
- Mark unavailable evidence explicitly. If research fails, keep the market rows and name the missing source.
- Never present an earlier scan as current. If a scope fails, show what failed instead of older data.
- Leave methodology and full coverage in the saved report, not in the chat brief. End with the one-line disclaimer.
- Never place trades.
