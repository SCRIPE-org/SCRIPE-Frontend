# Contributing to SCRIPE-Frontend

> **Proprietary Closed-Source Repository:** `SCRIPE-Frontend` is commercial, confidential software governed by [LICENSE](./LICENSE). Contributions are restricted to authorized SCRIPE engineers and contractors.

---

## 1. Prerequisites & Stack

- **Node.js** 26.12.1 · **pnpm** 12.15.0
- **Vite** with TanStack Router · **React 19.3.1** · **TypeScript 7.1.2**
- **Tailwind CSS 4.3.5** + Nexus Design Tokens
- **TanStack Query v5** (server state) · **Zustand v5** (client state) · **Zod v4** (validation)
- **Quality & Testing:** `oxlint` · `oxfmt` · `Vitest` · `Playwright`

---

## 2. Strict 5-Layer SOLID MVVM Architecture

All product features live inside isolated domain sub-modules under `src/modules/<workspace>/<module>/`:

```text
View (pure UI, <= 300 lines)
  └── ViewModel (custom hook: TanStack Query + Zustand + mutations)
        └── IRepository (domain contract + Zod entity mapping)
              └── Service (domain data orchestration)
                    └── IApiService (HTTP client)
```

### Mandatory Frontend Invariants

- Never call `getModuleApiService` directly inside Views or Components.
- Always compose UI using `@core/ui/*` primitives and `TanStackCrudTable` (never legacy `GenericTable` or raw `alert()`).
- Scope TanStack Query cache keys with `useCurrentTenantId()`.
- Maintain 100% **English + Arabic (RTL)** locale parity (`scripe validate-locales`, zero inline `isAr ?` ternaries).
- Never use Tailwind v3 removed utilities or non-quarter-step opacity/spacing classes (`FE-037`).
- Follow Domain-First Naming (`FE-034`) — zero `wave*`, `phase*`, `sprint*`, `task*`, `milestone*` filenames.

---

### Adding a page

Define pages directly in `src/routes/**/*.tsx` with `createFileRoute`. Put protected pages under `src/routes/_modules/({workspace})/`. Match the owning directory in `src/modules/`. Include the group in typed route IDs and omit it from URLs, navigation and permission entries. Keep shared React layouts, views and styles in `src/shell/`. Session handlers live in `server/session/`. The TanStack Router Vite plugin updates `src/routeTree.gen.ts` on dev and build. Commit only the source routes. The generated tree is ignored. Run `pnpm routes:generate` for a standalone refresh. Tests and type checking regenerate it automatically. Verify route parity in Vitest, then check direct navigation, refresh, menu access, permissions and RTL. See [route components and module views](docs/architecture/components.md). Install Playwright Chromium for host checks.

---

## 3. Branching & Micro-Commits

1. Branch from `origin/development` using `<type>/<ISSUE-KEY>-<domain-slug>` (`feat/`, `fix/`, `security/`, `refactor/`, `perf/`, `docs/`, `chore/`).
2. Never commit directly to `main` or `development`.
3. Commit each small compiling + tested slice immediately with Conventional Commits (`feat(crm): ...`, `test(crm): ...`).

---

## 4. Local Setup & Verification Gates

```bash
# Install & start dev server
pnpm install --frozen-lockfile
pnpm dev

# Verification gates (also runnable from monorepo root via `scripe`)
pnpm run lint                 # oxlint
pnpm exec oxfmt --check src/  # oxfmt formatting check
pnpm build                    # Vite updates the route tree and builds the app and Node host
pnpm typecheck                # Check against the refreshed tree
pnpm test --run               # Vitest including route parity
pnpm test:host                # Built host and browser checks
pnpm test:relay               # Session relay and trusted proxy checks

# From monorepo root:
scripe build frontend
scripe test frontend
scripe validate-locales
scripe arch-check --target frontend
```

---

## 5. Security, Code of Conduct & IP Assignment

- Report security vulnerabilities privately via [SECURITY.md](./SECURITY.md).
- Adhere to [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md).
- All contributions are exclusively owned by and assigned to SCRIPE under [LICENSE](./LICENSE).
