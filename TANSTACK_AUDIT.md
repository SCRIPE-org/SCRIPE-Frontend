# TanStack audit for SCRIPE

Reviewed on 20 December 2026 against the local MMC-Frontend checkout. The implementation branch includes SCRIPE frontend development through c64271b1f. Counts below come from a source scan during the review, before the later login and branding merges. They measure files referencing each API, excluding generated files, stories and tests. They do not measure runtime speed or coverage.

| Area                    | SCRIPE                                                                       | MMC                                                                                  | Assessment                                                                                                                                                                                               |
| ----------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| File routing            | 244 files with createFileRoute                                               | 81                                                                                   | Both generate src/routeTree.gen.ts and split routes through Vite. SCRIPE uses tsr.config.json and keeps error and loading components available independently of page chunks.                             |
| Navigation              | 6 route files with beforeLoad, 2 with validateSearch including this change   | 17 and 15                                                                            | MMC validates more URL state in routes. SCRIPE now validates Academy session groupId and handles repeated keys and leading zeroes. Changing the group resets list state.                                 |
| Data loading            | No route files with loader, 200 files with useQuery and 133 with useMutation | 52 route files with loader, 103 files with useQuery and 75 with useMutation          | MMC has more route prefetching. SCRIPE mounts repository-backed hooks under the workspace context. Before moving a request earlier, verify tenant and permission context and reuse the same query keys.  |
| Caching                 | Two-minute default freshness, focus refetch off, retry once                  | Router context carries a query client with 30-second preload staleness on the router | These timers control different caches. Session mutations now refresh active lists and mark other pages in the same scope stale.                                                                          |
| Table and virtual lists | Shared Table v8 adapter and two Virtual consumers                            | Shared Table v8 adapter, no useVirtualizer matches                                   | SCRIPE now uses stable item keys, measures table rows and binds the scroll viewport at layout. Grouped or expanded detail rows use normal rendering. Expanded large lists can cost more until collapsed. |
| Developer tools         | Query Devtools                                                               | Router and React devtools packages                                                   | Additional development panels are optional. No development-only UI is introduced in the production portal.                                                                                               |

## Workspace routing update, 28 December 2026

The frontend now uses React and React DOM 19.3.1, Vite 8.4.6, TanStack React Router 1.172.1, router plugin 1.170.3 and router CLI 1.168.4. These were the stable npm releases checked on this date. See [workspace route ownership](docs/architecture/components.md#choose-the-workspace) for the file convention. The generated tree retained all 236 full paths and 228 navigation destinations. The earlier comparison below records the versions measured at the time.

## Package decisions, 20 December 2026

Registry checks found Router 1.171.0, router plugin 1.170.1, CLI 1.168.2, React 19.3.1, Vite 8.4.4, TypeScript 7.1.2 and Tailwind 4.3.5 current. Updated Query 5.108.8 and its Devtools 5.107.1 to 5.108.9 and Virtual 3.15.3 to 3.15.4. Both applications declare Table v8. Retain 8.21.3 pending a separate migration to 9.3.1 with sorting, selection, grouped rows, keyboard navigation, saved layouts, RTL resizing and virtual scroll verification.

## Language and navigation

SCRIPE keeps its existing URLs and localized dictionaries. The scr_lang cookie drives initial document language and direction. The provider updates the active document during a language switch. Public and authenticated API requests now use that document language without replacing browser storage methods. The regression covers English, Arabic and switching back to English.

[TanStack Router internationalization](https://tanstack.com/router/latest/docs/guide/internationalization-i18n) supports locale parameters and URL rewrites. Adding prefixes would change shared links, deep links and authentication redirects. No prefix is needed for the current language preference contract.

## Verification limits

The local regression suites cover session search and cache isolation, grid and Kanban behavior and API language headers. Real browser checks are reported separately in the pull request. The code review does not establish a universal speed improvement. Performance comparisons require equivalent data, hardware and repeated runs.
