# SCRIPE operations frontend

Use Node 26 and the pinned pnpm version. Run pnpm dev on 3000. Edit page connectors in src/app and run pnpm routes. Commit generated wrappers and the route tree together. Use @core/routing adapters for navigation, @core/ui primitives and module-owned English and Arabic dictionaries. Preserve RTL and the View → ViewModel → Repository → Service boundary.

Run pnpm routes:check, pnpm typecheck, pnpm lint, pnpm test, pnpm build, pnpm test:relay and pnpm test:host. Keep relay secrets server-only. See README.md for the deployment contract.
