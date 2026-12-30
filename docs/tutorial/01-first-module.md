# 🏗️ Creating Your First Module

This tutorial will guide you through creating a new feature module using the **Verified Modular Monolith** pattern. We will build a simple "Categories" module.

---

## Step 1: Clone the Template

Create a `category` sub-module alongside `core` in the Catalog and Pricing workspace. Register its public alias in `tsconfig.json` following the existing module mappings.

```bash
# Structure should look like this:
src/modules/catalog-pricing/category/
├── di.ts
├── index.ts
└── src/
    ├── data/
    ├── domain/
    └── presentation/
```

---

## Step 2: Define the Domain

Create your entity in `src/domain/entities/Category.ts`.

```typescript
export interface CategoryData {
  id: string;
  name: string;
  status: "active" | "inactive";
}

export class Category {
  constructor(public readonly data: CategoryData) {}

  get id() {
    return this.data.id;
  }
  get name() {
    return this.data.name;
  }

  // Add domain logic here
}
```

---

## Step 3: Create the Repository

Implement the data fetching logic in `src/data/repositories/CategoryRepository.ts`.

```typescript
import { BaseRepository } from "@core/common/base-repository";

export class CategoryRepository extends BaseRepository {
  async getCategories(params: any) {
    return this.api.get("/categories", { params });
  }
}
```

---

## Step 4: Wire Dependencies

Register your repository in `di.ts`.

```typescript
import { getCoreContainer } from "@/core/di";
import { CategoryRepository } from "./src/data/repositories/CategoryRepository";

const { apiService } = getCoreContainer();

export const categoryContainer = {
  categoryRepository: new CategoryRepository(apiService),
};
```

---

## Step 5: Create the ViewModel

Use the **Generic CRUD Engine** in `src/presentation/viewmodels/useCategoryViewModel.ts`.

```typescript
import { useGenericQuery } from "@core/crud/hooks/useGenericQuery";
import { categoryContainer } from "../../di";

export function useCategoryViewModel() {
  const { data, isLoading } = useGenericQuery(
    ["categories", "list"],
    (params) => categoryContainer.categoryRepository.getCategories(params),
    { page: 1 },
  );

  return { data, isLoading };
}
```

## Step 6: Create the View

Assembler the UI in `src/presentation/views/CategoryView.tsx`.

```typescript
import { GenericCrudView } from "@core/crud/views/GenericCrudView";
import { useCategoryViewModel } from "../viewmodels/useCategoryViewModel";

export function CategoryView() {
  const vm = useCategoryViewModel();

  return (
    <GenericCrudView
      title="Categories"
      columns={[
        { accessorKey: 'name', header: 'Name' },
        { accessorKey: 'status', header: 'Status' }
      ]}
      crud={vm.crud} // Connect the engine
    />
  );
}
```

---

## Final Step: Export and Route

1. Export the view in `index.ts`.
2. Create `src/routes/_modules/(catalog-pricing)/categories.tsx` and import the view through the module export.

```tsx
import { createFileRoute } from "@tanstack/react-router";
import dynamic from "@core/routing/dynamic";

const CategoryView = dynamic(() =>
  import("@modules/category").then((m) => ({ default: m.CategoryView })),
);

export const Route = createFileRoute("/_modules/(catalog-pricing)/categories")({
  component: CategoryView,
});
```

3. Classify `/categories` in `src/core/config/app-route-manifest.ts`, register the permission in `PAGE_PERMISSIONS`, and add the menu entry and EN/AR labels.
4. Run `pnpm build`, `pnpm typecheck` and `pnpm test --run`. The Vite plugin updates `src/routeTree.gen.ts`. Leave it ignored and commit only the source route. Verify the URL on reload, including Arabic RTL and permission-denied behaviour.
