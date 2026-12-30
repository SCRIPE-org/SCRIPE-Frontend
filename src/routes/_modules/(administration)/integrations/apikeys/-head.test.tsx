import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  HeadContent,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { act, render, waitFor } from "@testing-library/react";
import { expect, it, onTestFinished, vi } from "vitest";
import { I18nProvider, useI18n } from "@core/providers/i18n-provider";
import { apiKeyHead } from "./-head";
import { useApiKeyHead } from "./-useApiKeyHead";

const { loaded } = vi.hoisted(() => ({ loaded: vi.fn() }));
vi.mock("@modules/integrations/apikeys/locales", async (importOriginal) => {
  loaded();
  return importOriginal();
});
vi.mock("@core/providers/tenant-branding-provider", () => ({
  useTenantBranding: () => ({ appName: "Club" }),
}));

it("loads keys metadata on demand, follows language changes without a reload, and releases the head on exit", async () => {
  const { lang, dir } = document.documentElement;
  const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  onTestFinished(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    scroll.mockRestore();
  });
  expect(loaded).not.toHaveBeenCalled();
  document.documentElement.lang = "ar";
  const initial = await apiKeyHead("detail");
  expect(loaded).toHaveBeenCalledOnce();
  const { en, ar } = await import("@modules/integrations/apikeys/locales");
  expect(initial.meta).toContainEqual({ title: ar.apikeys.detailTitle + " | SCRIPE" });
  expect(initial.meta).toContainEqual({
    name: "description",
    content: ar.apikeys.detailDescription,
  });

  const load = vi.fn();
  let switchLanguage: ReturnType<typeof useI18n>["setLanguage"];
  function Root() {
    switchLanguage = useI18n().setLanguage;
    return (
      <>
        <HeadContent />
        <Outlet />
      </>
    );
  }
  const root = createRootRoute({ component: Root });
  const pages = (["list", "detail"] as const).map((page) =>
    createRoute({
      getParentRoute: () => root,
      path: page,
      loader: load,
      head: () => apiKeyHead(page),
      component: function Page() {
        useApiKeyHead(page);
        return null;
      },
    }),
  );
  const next = createRoute({
    getParentRoute: () => root,
    path: "next",
    head: () => ({ meta: [{ title: "Next" }, { name: "description", content: "Next page" }] }),
  });
  const router = createRouter({
    routeTree: root.addChildren([...pages, next]),
    history: createMemoryHistory({ initialEntries: ["/list"] }),
  });
  const view = render(
    <I18nProvider locales={[{ en, ar }]} initialLanguage="ar" isolatedPreview>
      <RouterProvider router={router} />
    </I18nProvider>,
  );
  function check(title: string, description: string) {
    expect(document.title).toBe(title);
    expect(document.head.querySelector('meta[name="description"]')?.getAttribute("content")).toBe(
      description,
    );
  }
  await waitFor(() => check(ar.apikeys.title + " | Club", ar.apikeys.description));
  act(() => switchLanguage("en"));
  expect(document.documentElement.dir).toBe("ltr");
  check(en.apikeys.title + " | Club", en.apikeys.description);
  expect(load).toHaveBeenCalledOnce();
  act(() => router.history.push("/detail"));
  await waitFor(() => check(en.apikeys.detailTitle + " | Club", en.apikeys.detailDescription));
  act(() => switchLanguage("ar"));
  expect(document.documentElement.dir).toBe("rtl");
  check(ar.apikeys.detailTitle + " | Club", ar.apikeys.detailDescription);
  expect(load).toHaveBeenCalledTimes(2);
  act(() => router.history.push("/next"));
  await waitFor(() => check("Next", "Next page"));
  view.unmount();
});

it("restores the host fallback without replacing metadata now owned by another route", async () => {
  const { en, ar } = await import("@modules/integrations/apikeys/locales");
  const heading = document.createElement("title");
  heading.textContent = "Original";
  const fallback = document.createElement("meta");
  fallback.name = "description";
  fallback.content = "Fallback";
  const managed = fallback.cloneNode() as HTMLMetaElement;
  document.head.append(heading, fallback, managed);
  onTestFinished(() => {
    heading.remove();
    fallback.remove();
    managed.remove();
  });
  function Page() {
    useApiKeyHead("list");
    return null;
  }
  const view = render(
    <I18nProvider locales={[{ en, ar }]} initialLanguage="en" isolatedPreview>
      <Page />
    </I18nProvider>,
  );
  expect(heading.textContent).toBe(en.apikeys.title + " | Club");
  expect(fallback.content).toBe(en.apikeys.description);
  expect(managed.content).toBe(en.apikeys.description);
  managed.content = "Another page";
  view.unmount();
  expect(heading.textContent).toBe("Original");
  expect(fallback.content).toBe("Fallback");
  expect(managed.content).toBe("Another page");
});
