# SCRIPE operations frontend

Use Node 26 and the pinned pnpm version. Run pnpm dev on 3000. Define pages directly in `src/routes/**/*.tsx` with `createFileRoute`. Put protected pages under `src/routes/_modules/`. Keep shared React layouts, views and styles in `src/shell/`. Session handlers live in `server/session/`. The TanStack Router Vite plugin updates `src/routeTree.gen.ts` on dev and build. Commit only the source routes. The generated tree is ignored. Run `pnpm routes:generate` for a standalone refresh. Tests and type checking regenerate it automatically. Use @core/routing adapters for navigation, @core/ui primitives and module-owned English and Arabic dictionaries. Preserve RTL and the View → ViewModel → Repository → Service boundary.

Run `pnpm lint`, `pnpm build`, `pnpm typecheck`, `pnpm test --run`, `pnpm test:host` and `pnpm test:relay` in that order. Keep relay secrets server-only. See README.md for the deployment contract.
