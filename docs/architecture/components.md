# Route components and module views

An administrator opening `/roles/42` reaches the pathless `_modules` layout and the `roles/$id.tsx` route. That file reads the identifier, sets route metadata and renders the identity module's view. The view delegates queries, mutations and UI state to its ViewModel.

```mermaid
flowchart LR
  Shell[Module layout] --> Route[Role detail route]
  Route --> View[RoleDetailView]
  View --> VM[ViewModel]
  VM --> Repo[Repository]
  Repo --> Service[Service]
  Service --> API[IApiService]
```

## Define a route

Edit the file under `src/routes/` directly. The route identifier includes the pathless layout. The browser URL omits it. This abbreviated example from [the role detail route](../../src/routes/_modules/roles/$id.tsx) keeps the parameter handling beside the route declaration.

```tsx
import { createFileRoute } from "@tanstack/react-router";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const RoleDetailView = dynamic(
  () => import("@modules/identity/roles/src/presentation/views/RoleDetailView"),
);

export const Route = createFileRoute("/_modules/roles/$id")({
  component: RolePage,
});

function RolePage() {
  const { id } = Route.useParams();
  return (
    <ModuleErrorBoundary moduleName="roles.roleDetails">
      <RoleDetailView roleId={id} />
    </ModuleErrorBoundary>
  );
}
```

Follow the neighbouring routes for `head`, `pendingComponent`, `errorComponent` and `notFoundComponent`. Parent layouts render an `Outlet` so navigation between siblings retains the shell. Use `@core/routing` adapters for application navigation.

## Choose where code belongs

| Location                | Responsibility                                                                 |
| ----------------------- | ------------------------------------------------------------------------------ |
| `src/routes/__root.tsx` | Root layout and shared routing context                                         |
| `src/routes/_modules/`  | Protected route definitions, URL parameters and page composition               |
| `src/shell/`            | Shared React layouts, standalone views and styles                              |
| `server/session/`       | First-party session handlers                                                   |
| `src/modules/`          | Feature views, ViewModels, components, repositories, services and locale files |
| `src/core/ui/`          | Shared buttons, fields, dialogs, tables and other primitives                   |
| `server/`               | Document delivery, headers and server-side dispatch to session handlers        |

The browser renders the React UI. Hooks and event handlers require no component directive. Keep relay secrets and private configuration in the host. The backend enforces permissions and tenant isolation.

## Build a module view

Use the sub-module's ViewModel for form state, data fetching and commands. Pass its values and handlers to shared `@core/ui/*` primitives. Keep requests behind the repository and service boundary. Components should never import API factories or transport DTOs.

Use `Language()` and `t()` for static labels, errors and descriptions. Add both English and Arabic strings to the sub-module's locale dictionaries. Verify focus order, keyboard navigation and layout in LTR and RTL.

## Verify a route change

1. Classify the route in `src/core/config/app-route-manifest.ts`. Check `PAGE_PERMISSIONS`, menu destinations, direct navigation and access denial for other tenants.
2. Run `pnpm build` and then `pnpm typecheck`. The Vite plugin updates `src/routeTree.gen.ts` during development and builds. Commit only the source routes. The tree is generated locally and ignored.
3. Run `pnpm test --run` for Vitest parity and regression checks. After building, run `pnpm test:host` and `pnpm test:relay` for the production host and session boundary.
4. Open the deep link in both languages. Reload and navigate back through the parent layout. Verify the loading, missing-record and access-denied states.
