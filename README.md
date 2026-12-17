# SCRIPE-Frontend

[![License: Proprietary](https://img.shields.io/badge/License-Proprietary-111827.svg)](./LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16.4.6-000000.svg)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-2563eb.svg)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4.3.5-38bdf8.svg)](https://tailwindcss.com/)

> **SCRIPE Enterprise Web Platform** — Next.js 16.4.6 · React 19.3.1 · TypeScript 5 · Tailwind CSS 4.3.5 · Strict 5-Layer SOLID MVVM · 17 Isolated Domain Sub-Modules · Bilingual EN/AR (RTL)

---

## Stack & Key Capabilities

- **Framework & UI:** Next.js 16.4.6 (App Router), React 19.3.1, TypeScript 5, Tailwind CSS 4.3.5, Nexus Design Tokens, `@core/ui/*` primitives, and `TanStackCrudTable`.
- **State & Contracts:** TanStack Query v5 (server state scoped by `useCurrentTenantId()`), Zustand v5 (client state), and Zod v4 (runtime schema validation).
- **Strict 5-Layer SOLID MVVM:** `View -> ViewModel -> IRepository -> Service -> IApiService` with zero DTO leakage or direct API calls in Views.
- **Security & PBAC:** `HttpOnly` session cookies, route `PAGE_PERMISSIONS`, `@core/hooks/use-permission`, multi-plane context cache isolation, and sandboxed branding/preview containment.
- **Bilingual Parity:** Native English (LTR) and Arabic (RTL) dictionaries enforced by `scripe validate-locales`.
- **Tooling:** `oxlint`, `oxfmt`, `Vitest`, `Playwright`, and Storybook.

---

## Directory Structure & 17 Modules

```text
src/
├── app/            # Next.js App Router route connectors & RBAC route guards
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

- **Node.js** >= 22
- **pnpm** >= 9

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

## Verification & Quality Gates

```bash
# Direct package scripts
pnpm run lint                 # oxlint
pnpm exec oxfmt --check src/  # oxfmt formatting check
pnpm run test                 # Vitest suite
pnpm run build                # Next.js production build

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
