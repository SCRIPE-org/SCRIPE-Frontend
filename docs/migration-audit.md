# SCRIPE operations frontend benchmark and release audit

**19 December 2026 · Production build · Windows loopback**

## Build follow-up after the migration

The earlier migration tables below are historical. This follow-up uses the production Node host built from `f42092963` with local public URLs. Fresh 390 × 844 Chrome contexts requested the same JavaScript in English and Arabic. We counted unique same-origin JS requests through 700 ms after the first visible login input, then gzipped each file individually.

| Measurement                              | Earlier audit |  Follow-up |
| ---------------------------------------- | ------------: | ---------: |
| Login JS requests                        |            55 |         80 |
| Login JS raw bytes                       |     2,335,622 |  2,343,828 |
| Login JS gzip bytes                      |       665,750 |    674,153 |
| All JS files including the layout worker |           838 |        885 |
| All JS raw bytes                         |    18,140,723 | 18,438,789 |
| All JS gzip bytes                        |     4,965,355 |  5,065,982 |

Login still transfers 70.0% less compressed JS than the archived Next.js measurement. It costs 25 extra requests and 8,403 more gzip bytes against the prior Vite audit. Measure a throttled mobile waterfall before claiming faster startup. The full application grew 100,627 gzip bytes.

The supplied build log showed six chunks over 500 kB. The largest regular chunk now measures 451,993 bytes. The workflow chunk went from 1,955.96 to 312.92 kB and the customizer from 926 to 392.56 kB. ELK still costs 1,634.90 kB as a separate worker fetched for layout. Chrome verified opposite node order for left-to-right and right-to-left layouts.

The supplied client and host builds took 34.55 s and 17.19 s. The final local repeat took 21.20 s and 56 ms. Compression now runs during the client build. One earlier repeat reported plugin timing dominated by output-directory preparation. Cache and machine load vary. No warning thresholds changed.

Type checking, relay tests, 63 focused tests, 235 manifest entries and EN/AR login journeys passed. Both Brotli and gzip outputs for 375 assets matched their original bytes. Signed-in CRM persistence, payments and remote deployment still need separate verification.

## Original migration benchmark

A fresh login requests **665,750 bytes of gzipped JavaScript**. That is 70.4% less than the recorded Next.js login and 70.3% less than the native TanStack baseline. Across all routes, including code deferred until later visits, the reduction against Next.js is 13.2%.

## What a visitor loads

| Measurement                            | Recorded Next.js | Native Vite before optimization | Optimized Vite | Change vs Next |
| -------------------------------------- | ---------------: | ------------------------------: | -------------: | -------------: |
| Login JS files                         |               75 |                               4 |             55 |         -26.7% |
| Login JS raw bytes                     |        8,144,976 |                       8,394,130 |      2,335,622 |         -71.3% |
| Login JS gzip bytes                    |        2,250,766 |                       2,245,080 |        665,750 |         -70.4% |
| Login CSS raw bytes                    |          444,062 |                         454,664 |        442,037 |          -0.5% |
| Login CSS gzip bytes                   |           61,430 |                          62,474 |         59,938 |          -2.4% |
| HTML entry and JS preloads, gzip bytes |                — |                       2,244,797 |        556,784 |              — |

The 16 December MMC benchmark reported **460.49 KB** for the HTML entry and preloads and **60.6%** savings against its own Next.js login. Compare that figure with SCRIPE's final row. A browser also fetches route chunks after parsing the document. Comparing MMC's entry alone with SCRIPE's full login would misstate the difference. The applications have different workloads and hosting responsibilities.

The application now starts with core and authentication translations in both languages. When a workspace is needed, React loads its registrations and dictionaries together. The same provider retains language state during navigation. Workspace-specific identity, customization, entitlements and custom-field registrations can stay out of the login path.

**Trade-off.** Login saves 1,579,330 compressed JS bytes compared with the native baseline, at the cost of 51 additional JS requests. Total JS grew by 209,174 compressed bytes against that baseline. The bootstrap is still larger than MMC's. Test a throttled connection and a signed-in transition before extrapolating these local timings to real users. The intermediate split emitted 1,272 JS files and loaded 676,437 gzip bytes across 56 login requests. TanStack's component-only split reduced the build by 434 files and the login by 10,687 bytes. It removed just one request from the login path. Check the browser waterfall over a mobile network before combining shared chunks further.

## Production assets across all routes

| Measurement                                 | Recorded Next.js | Native Vite before optimization | Optimized Vite | Change vs Next |
| ------------------------------------------- | ---------------: | ------------------------------: | -------------: | -------------: |
| JS files                                    |              513 |                             824 |            838 |          63.4% |
| JS raw bytes                                |       21,225,080 |                      17,873,922 |     18,140,723 |         -14.5% |
| JS gzip bytes                               |        5,718,389 |                       4,756,181 |      4,965,355 |         -13.2% |
| CSS files                                   |                5 |                               4 |              6 |          20.0% |
| CSS raw bytes                               |          467,887 |                         496,246 |        496,248 |           6.1% |
| CSS gzip bytes                              |           66,225 |                          70,979 |         71,659 |           8.2% |
| Browser output bytes including public files |                — |                      51,818,185 |     52,084,930 |              — |
| Server entry bytes                          |                — |                         103,995 |        103,997 |              — |

The historical Next.js output occupied 826,234,101 bytes including build cache and server code. Vite browser output excludes precompressed copies. Disk figures describe different artifacts and cannot establish a download speedup. SCRIPE still needs the Node host for first-party sessions, redirects and per-response security headers. A static-only release would omit these behaviors.

## Chrome measurements

| Local measurement                   | Native Vite before optimization |  Optimized Vite |
| ----------------------------------- | ------------------------------: | --------------: |
| Login HTML first response, ms       |                            77.8 |            38.2 |
| Median over next five responses, ms |                             3.1 |             1.5 |
| EN visible input, median ms (range) |               1,036 (985–1,413) | 926 (899–1,575) |
| AR visible input, median ms (range) |               1,031 (989–1,135) | 982 (935–1,502) |

The historical Next.js run observed a 13,974 ms first HTML response and a 318 ms median warm response. Its single EN and AR samples reached visible input at 5,278 and 6,987 ms after waiting for page load. These are historical context only. Next rendered HTML on the server. The browser starts SCRIPE from a document shell. Machine contention, caches, API availability and the wait condition all affect these observations.

### Visual and navigation checks

Each Vite build passed 12 fresh contexts. Every visit showed a login input, the localized password recovery link, the expected document language and reading direction, and no horizontal overflow. The final desktop and mobile samples in both languages also navigated to password recovery, waited for an input, and returned via Back without a document reload. No uncaught page errors occurred.

| Login capture with animations disabled | Pixels changed vs native baseline | Pixels with any channel changing by more than 16 of 255 |
| -------------------------------------- | --------------------------------: | ------------------------------------------------------: |
| Desktop EN                             |                                24 |                                                       4 |
| Desktop AR                             |                                19 |                                                       0 |
| Mobile EN                              |                                25 |                                                       0 |
| Mobile AR                              |                                19 |                                                       9 |

The larger differences were confined to x 1236–1240 and y 584–588 on the English desktop capture and x 141–156 and y 664–713 on the Arabic mobile capture. This comparison covers the login screen in dark appearance. It does not establish pixel equality across all themes, routes or authenticated features.

## Build, tooling and dependencies

Both SCRIPE versions use React 19.3.1. The optimized app uses Vite 8.4.4, TanStack Router 1.171.0, TypeScript 7.1.2 and Tailwind 4.3.5. Local measurements used Node 26.12.1 and pnpm 12.15.0.

| Warm workspace command | Elapsed seconds | Result                               |
| ---------------------- | --------------: | ------------------------------------ |
| `pnpm build`           |          26.398 | Passed, browser assets and Node host |
| `pnpm typecheck`       |           2.367 | Passed                               |
| `pnpm lint`            |           1.896 | Passed with warnings                 |
| `pnpm test:relay`      |           0.909 | Passed                               |
| `pnpm test:host`       |           5.533 | Passed                               |

The earlier isolated production run recorded 727.87 s for Next.js including type checking and 173.70 s plus 56.16 s for Vite and type checking separately. The new measurements are warm repeats. Cache state and concurrent workloads differ, so no build speed ratio is claimed. The original development login returned HTTP 500. A cold development startup ratio would be misleading.

The historical app declared 102 runtime and 32 development dependencies. The current manifest declares 102 and 33. The archived dependency audit reported 935 total dependencies. The current `pnpm audit --ignore-workspace --json` reports 894. Both scans reported zero advisories at measurement time. Dependency scans do not verify application permissions or session handling.

## How to reproduce

1. Use [the Next.js source](https://github.com/SCRIPE-org/SCRIPE-Frontend/commit/c649da7a48e46b12f96c23e119f7d71bdb679a11), [the native routing baseline](https://github.com/SCRIPE-org/SCRIPE-Frontend/commit/e425fe6eebb221bf0ab838e79601b083c1341044) and the optimized application in separate checkouts. Historical Next.js results come from the archived 18 December benchmark. The earlier isolated Vite proof of concept measured 2,122,296 bytes of login JS gzip and 4,741,641 bytes across all routes. It is a different build from both Vite columns.
2. Run `pnpm install --frozen-lockfile`, `pnpm build`, `pnpm typecheck` and `pnpm lint` in the Vite checkout. Start the compiled Node host with `pnpm start`. Measure the first six requests to `/login` after host readiness. Record time until response headers. Drain each response before the next request.
3. Use Chrome 159.0.8154.59 with dark appearance, no network throttling and a fresh context per visit. Set the `scr_lang` cookie to `en` or `ar`. Alternate the language order over five pairs at 1440 × 900. Time navigation until the first visible input. Wait for fonts and network idle, then record unique successful JS and CSS asset URLs before interacting. Repeat once per language at 390 × 844. Exclude mobile from desktop timing medians.
4. Read matching files from `dist/assets` and gzip each independently with the Node zlib defaults. Sum the lengths for login and for all JS and CSS separately. Count only the JS links in the built document for the entry metric. These are normalized gzip estimates. Actual transport can use Brotli, cache hits and additional requests.
5. Verify route generation with `git check-ignore src/routeTree.gen.ts` and `git diff --exit-code -- src/routes` after building. Run `pnpm test --run`, `pnpm test:relay` and `pnpm test:host` with Chromium available. Record results on the exact revision in [PR 226](https://github.com/SCRIPE-org/SCRIPE-Frontend/pull/226).

## Release and rollback

- The migration baseline has 235 page patterns and 14 layouts. Anonymous status checks exercise entry guards. Revalidate signed-in behavior, tenant isolation, session renewal, MFA, federation, logout, RTL keyboard navigation and language switching through the staging TLS proxy.
- Earlier integration used a separately patched local API. Confirm persistence before retrying any CRM save that returned 403. Validate the Stripe dashboard with the configured backend. Anonymous measurements cannot certify those workflows.
- Deploy the host and assets together. Keep the previous image, environment and proxy settings together for rollback. Restore them together if sessions, protected redirects or deep links regress. This change requires no schema migration.
