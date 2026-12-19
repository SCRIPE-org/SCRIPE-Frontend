# Operations frontend migration audit

The candidate moves SCRIPE from Next.js 16 to Vite 8.4.4 and TanStack Router 1.171.0. Both builds use React 19.3.1. The candidate uses TypeScript 7.1.2 and Tailwind 4.3.5. The documentation portal and Dev Tools Studio keep separate runtimes.

## Browser assets

| Sum across all routes | Recorded Next.js | Initial isolated Vite build | Current migration branch |
| --------------------- | ---------------: | --------------------------: | -----------------------: |
| JavaScript files      |              513 |                         860 |                      824 |
| JavaScript bytes      |       21,225,080 |                  17,739,119 |               17,873,922 |
| JavaScript gzip bytes |        5,718,389 |                   4,741,641 |                4,756,181 |
| CSS files             |                5 |                           3 |                        4 |
| CSS bytes             |          467,887 |                     464,190 |                  496,246 |
| CSS gzip bytes        |           66,225 |                      64,396 |                   70,979 |

The current build saves 962,208 gzip bytes in JavaScript (16.8%). CSS costs an additional 4,754 gzip bytes (7.2%). The initial JS entry alone is 2,244,019 bytes gzip before its other dependencies. The application loads both language dictionaries up front to keep translated labels available at first render. More chunks can mean additional requests during navigation. These totals include lazy routes. To repeat, build with the pinned toolchain, group files in dist/assets by .js and .css, compress each file individually with Node zlib.gzipSync defaults and sum by group. Exclude source maps, precompressed copies, server bundles and public media.

## Earlier same-machine comparison

| Windows local measurement                |                       Next.js |                       Isolated Vite candidate |
| ---------------------------------------- | ----------------------------: | --------------------------------------------: |
| Production command                       | 727.87 s including type check | 173.70 s plus 56.16 s for separate type check |
| Login JS gzip                            |                   2,250,766 B |                                   2,122,296 B |
| Login CSS gzip                           |                      61,430 B |                                      59,595 B |
| Median warm HTML response, five requests |                        318 ms |                                        7.5 ms |
| English login input visible              |                      5,278 ms |                                      3,525 ms |
| Arabic login input visible               |                      6,987 ms |                                      3,487 ms |

Source measurements come from the sibling proof of concept’s BENCHMARK_AUDIT_REPORT.md. Login JS fell 5.7% in that comparison. The timing runs used different cache states and competing machine load. HTML compares server rendering with an HTML shell. Login measurements used one fresh desktop context per language. Repeat on staging with comparable cache, compression and network settings before setting performance targets. No production speedup is established.

## Acceptance and rollback

- The migration baseline covers 235 page patterns and 14 layouts. Run `pnpm build` to refresh the TanStack route tree, then `pnpm typecheck` and `pnpm test --run` for type and parity checks. Review and commit the tree with native route files. Run `pnpm test:relay` and `pnpm test:host` to exercise the compiled server, origin and cookie policy, documentation redirects, redirects for protected paths, mobile login and EN/AR direction. Route status checks do not exercise every signed-in operation.
- Earlier authenticated checks used a separately patched local API. Revalidate sign-in, refresh, logout, MFA, federation, tenant changes and permissions through the actual TLS proxy. Confirm Arabic keyboard navigation, RTL layout and theme persistence.
- Resolve the earlier CRM save that returned 403 after persistence before retrying writes. Confirm Stripe dashboard responses against a configured backend. Neither workflow is certified by this migration.
- Release the browser bundle and host as a pair. Retain the previous application image, its environment and proxy routing. Restore all three together if session refresh, authentication redirects or deep links regress. No schema migration is required.
