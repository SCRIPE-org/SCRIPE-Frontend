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
src/
├── app/            # TanStack Router route connectors & RBAC route guards
├── core/           # Shared kernel (auth, crud, hooks, locales, network, query, store, ui, utils)
├── features/       # Cross-cutting feature integrations
└── modules/        # 17 Isolated Domain Sub-Modules
```

| Domain Group | Sub-Modules (`src/modules/`) |
|---|---|
| **Platform Core & Identity** | `admin`, `organization-core`, `party-kernel`, `shared` |
| **Commercial & Operations** | `billing`, `catalog-pricing`, `crm`, `finance`, `hrms`, `work-management` |
| **Extensibility & Insights** | `analytics`, `custom-fields`, `marketplace`, `media`, `plugins` |
| **Sports & Verticals** | `academy`, `venue` |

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

The operations app uses port 3000. The separate comparison build can use 3001. The Docs Portal runs on 3002. Configure VITE_APP_URL, VITE_API_URL and VITE_DOCS_URL for each environment. The local API is http://localhost:5035/api. Leave optional module URLs blank when using the monolith. Supply the same public settings at build time and when starting the Node process. The standalone host reads its process environment directly. Vite accepts legacy public build variable names during transition, with VITE_ taking priority.

Edit page connectors in src/app, then run pnpm routes and pnpm routes:check. Commit generated route wrappers and the route tree. Keep application navigation in @core/routing and permissions in the existing permission registry. Use pnpm typecheck separately from pnpm build. Run pnpm test:relay and pnpm test:host after building with Playwright Chromium installed.

Deploy dist and build-server together. Start with pnpm start behind a TLS proxy on the same host network. Preserve Host. Set SCRIPE_PUBLIC_ORIGINS to the comma-separated HTTPS origins, SCRIPE_API_INTERNAL_URL to the internal API base, SCRIPE_SESSION_RELAY_HMAC_SECRET to the backend relay key and SCRIPE_TRUSTED_PROXY_SECRET to an independent random 32-byte value encoded as 64 lowercase hexadecimal characters. Keep every secret outside the browser environment.

Route /api/auth/session/establish, /api/auth/session/refresh, /api/auth/session/logout, /api/auth/sso/bind and /api/auth/sso/consume-binding to the Node host. Strip caller-supplied X-Scripe-Proxy-Secret and X-Scripe-Client-IP before injecting the proxy key and the verified peer IP. Send other API requests and hub upgrades to .NET. Static hosting alone cannot serve authentication.

See the [migration audit](docs/migration-audit.md) for bundle measurements, acceptance criteria and rollback.

## Verification & Quality Gates

```bash
# Direct package scripts
pnpm run lint                 # oxlint
pnpm exec oxfmt --check src/  # oxfmt formatting check
pnpm run test                 # Vitest suite
pnpm run build                # Vite client and Node host build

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
