# SCRIPE operations frontend

Use Node 26 and the pinned pnpm version. Run pnpm dev on 3000. Define pages directly in `src/routes/**/*.tsx` with `createFileRoute`. Put protected pages under `src/routes/_modules/`. Keep shared layouts, shell components, large standalone views and API handlers in `src/app/`. The TanStack Router Vite plugin updates `src/routeTree.gen.ts` on dev and build. Review and commit that tree with the route files. Use @core/routing adapters for navigation, @core/ui primitives and module-owned English and Arabic dictionaries. Preserve RTL and the View → ViewModel → Repository → Service boundary.

Run `pnpm lint`, `pnpm build`, `pnpm typecheck`, `pnpm test --run`, `pnpm test:host` and `pnpm test:relay` in that order. Keep relay secrets server-only. See README.md for the deployment contract.
