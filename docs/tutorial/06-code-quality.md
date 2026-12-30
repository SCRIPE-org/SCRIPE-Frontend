# Code quality and route verification

## Check a change

Run these commands from `SCRIPE-Frontend` with the pinned pnpm version. The host checks require a production build and Playwright Chromium.

```bash
pnpm lint
pnpm format:check
pnpm build
pnpm typecheck
pnpm test --run
pnpm test:host
pnpm test:relay
```

## Routing and type safety

Write native `createFileRoute` declarations in `src/routes/`. The Vite plugin regenerates `src/routeTree.gen.ts` on development startup and production builds. The tree stays out of Git. Both `pnpm typecheck` and `pnpm test` run the generator first. Vitest checks route parity.

If an identifier fails to typecheck, compare the route filename with its `createFileRoute` argument. A protected detail page such as `src/routes/_modules/(administration)/roles/$id.tsx` uses the identifier `/_modules/(administration)/roles/$id` and the browser path `/roles/42`. Rebuild and inspect the resulting tree diff.

## Formatting and linting

Oxlint uses `.oxlintrc.json`. Oxfmt uses `.oxfmtrc.json` with double quotes, semicolons, trailing commas and a print width of 100. The formatter excludes generated output, including `src/routeTree.gen.ts`.

Use `pnpm exec oxfmt --check src/routes` to check route formatting. For focused fixes, run `pnpm exec oxfmt "src/routes/_modules/(administration)/users.tsx"` or `pnpm exec oxlint --fix "src/routes/_modules/(administration)/users.tsx"` on the file you own. Review the resulting diff before staging.

The `lint-staged` configuration in `package.json` covers selected files. Run the verification commands above even when a local hook succeeds.

## Before review

Check that protected routes have a manifest entry and permission mapping. Exercise deep links, refresh, error boundaries, and English and Arabic navigation. Include the test results and any unverified flows in the pull request.
