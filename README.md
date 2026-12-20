# SCRIPE-Frontend

[![License: Proprietary](https://img.shields.io/badge/License-Proprietary-111827.svg)](./LICENSE)
[![Vite](https://img.shields.io/badge/Vite-8.4.4-646cff.svg)](https://vite.dev/)
[![React](https://img.shields.io/badge/React-19.3.1-2563eb.svg)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4.3.5-38bdf8.svg)](https://tailwindcss.com/)

> **SCRIPE Enterprise Web Platform** — Vite · React 19.3.1 · TypeScript 7.1.2 · Tailwind CSS 4.3.5 · Strict 5-Layer SOLID MVVM · 17 Isolated Domain Sub-Modules · Bilingual EN/AR (RTL)

---

## Stack & Key Capabilities

- **Framework & UI:** Vite 8.4.4 + TanStack Router, React 19.3.1, TypeScript 7.1.2, Tailwind CSS 4.3.5, Nexus Design Tokens, `@core/ui/*` primitives, and `TanStackCrudTable`.
- **State & Contracts:** TanStack Query v5 (server state scoped by `useCurrentTenantId()`), Zustand v5 (client state), and Zod v4 (runtime schema validation).
- **Strict 5-Layer SOLID MVVM:** `View -> ViewModel -> IRepository -> Service -> IApiService` with zero DTO leakage or direct API calls in Views.
- **Security & PBAC:** `HttpOnly` session cookies, route `PAGE_PERMISSIONS`, `@core/hooks/use-permission`, multi-plane context cache isolation, and sandboxed branding/preview containment.
- **Bilingual Parity:** Native English (LTR) and Arabic (RTL) dictionaries enforced by `scripe validate-locales`.
- **Tooling:** `oxlint`, `oxfmt`, `Vitest`, `Playwright`, and Storybook.

---

## Directory Structure & 17 Modules

```text
server/session/     # First-party session and SSO handlers for the Node host
src/
├── routes/         # Native TanStack Router route definitions and page components
├── router.tsx       # getRouter creates the application router
├── app/            # Shell, layouts and standalone views
├── core/           # Shared kernel (auth, crud, hooks, locales, network, query, store, ui, utils)
├── features/       # Cross-cutting feature integrations
└── modules/        # 17 Isolated Domain Sub-Modules
```

| Domain Group                 | Sub-Modules (`src/modules/`)                                              |
| ---------------------------- | ------------------------------------------------------------------------- |
| **Platform Core & Identity** | `admin`, `organization-core`, `party-kernel`, `shared`                    |
| **Commercial & Operations**  | `billing`, `catalog-pricing`, `crm`, `finance`, `hrms`, `work-management` |
| **Extensibility & Insights** | `analytics`, `custom-fields`, `marketplace`, `media`, `plugins`           |
| **Sports & Verticals**       | `academy`, `venue`                                                        |

Each sub-module follows Clean Architecture separation (`di.ts`, `index.ts`, `domain/`, `data/`, `presentation/viewmodels|views|components`).

---

## Getting Started

### Prerequisites

- **Node.js** 26.12.1
- **pnpm** 12.15.0

### Local Development

```bash
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev
```

Or from the **SCRIPE monorepo root**:

```bash
scripe dev frontend
```

---

## Routing and production hosting

The operations app uses port 3000. The Docs Portal runs on 3002. Configure `VITE_APP_URL`, `VITE_API_URL` and `VITE_DOCS_URL` for each environment. The local API is http://localhost:5035/api. Leave optional module URLs blank when using the monolith. Rename old public settings in local profiles and CI to use the `VITE_` prefix, preserving each suffix and its case. Supply the same public settings at build time and when starting the Node process. The standalone host reads its process environment directly. Never use a `VITE_` prefix for server credentials or session secrets.

Define pages directly in `src/routes/**/*.tsx` with `createFileRoute`. Put protected pages under `src/routes/_modules/`. Keep shared React layouts, views and styles in `src/shell/`. Session handlers live in `server/session/`. The TanStack Router Vite plugin updates `src/routeTree.gen.ts` on dev and build. Commit only the source routes. The generated tree is ignored. Run `pnpm routes:generate` for a standalone refresh. Tests and type checking regenerate it automatically. Keep application navigation in `@core/routing` and classify access in `src/core/config/app-route-manifest.ts` and `PAGE_PERMISSIONS`. See the [route and component guide](docs/architecture/components.md) for an example. Install Playwright Chromium for browser checks.

The route file is the source of truth. For example, `src/routes/_auth/login.tsx` serves `/login`. The `_auth` prefix creates a pathless layout. A segment such as `$id.tsx` supplies a route parameter. Prefix colocated helpers with `-` to exclude them. The generated tree gives `src/router.tsx` its runtime hierarchy and TypeScript its route types. After a fresh checkout, run `pnpm routes:generate` before using bare `tsc` or `vitest`. CI compares the Vite and CLI outputs. Never hand-edit or force-add the generated file.

If a branch switch leaves Vite unable to resolve an existing `@core` module, check its filename, case and alias, then restart `scripe dev frontend`. A production build is unnecessary for a dev-server restart. Use `scripe build frontend --strict` with CLI 5.3.0 to check build warnings and run `pnpm typecheck` separately.

Deploy dist and build-server together. Start with pnpm start behind a TLS proxy on the same host network. Preserve Host. Set SCRIPE_PUBLIC_ORIGINS to the comma-separated HTTPS origins, SCRIPE_API_INTERNAL_URL to the internal API base, SCRIPE_SESSION_RELAY_HMAC_SECRET to the backend relay key and SCRIPE_TRUSTED_PROXY_SECRET to an independent random 32-byte value encoded as 64 lowercase hexadecimal characters. Keep every secret outside the browser environment.

Route /api/auth/session/establish, /api/auth/session/refresh, /api/auth/session/logout, /api/auth/sso/bind and /api/auth/sso/consume-binding to the Node host. Strip caller-supplied X-Scripe-Proxy-Secret and X-Scripe-Client-IP before injecting the proxy key and the verified peer IP. Send other API requests and hub upgrades to .NET. Static hosting alone cannot serve authentication.

See the [migration audit](docs/migration-audit.md) for bundle measurements, acceptance criteria and rollback.

## Verification & Quality Gates

```bash
# Direct package scripts
pnpm run lint                 # oxlint
pnpm exec oxfmt --check src/  # oxfmt formatting check
pnpm build                    # Vite updates the route tree and builds the app and Node host
pnpm typecheck                # Check against the refreshed tree
pnpm test --run               # Vitest including route parity
pnpm test:host                # Built host and browser checks
pnpm test:relay               # Session relay and trusted proxy checks

# From monorepo root
scripe build frontend
scripe test frontend
scripe validate-locales
scripe arch-check --target frontend
```

---

## Governance & Licensing

**Proprietary & Confidential** — Copyright (c) 2025-2026 SCRIPE. All rights reserved.  
This repository is closed-source commercial software; see [LICENSE](./LICENSE) for full terms.

- [Security Policy](./SECURITY.md)
- [Contributing Guide](./CONTRIBUTING.md)
- [Engineering Code of Conduct](./CODE_OF_CONDUCT.md)
