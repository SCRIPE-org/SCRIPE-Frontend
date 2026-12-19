import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import dynamic from "./dynamic";
import Image from "./image";
import Link from "./link";
import {
  parseSearch,
  ReadonlyURLSearchParams,
  resolveHref,
  stringifySearch,
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
  type AppRouterInstance,
} from "./navigation";

vi.unmock("@core/routing/navigation");

describe("SCRIPE routing", () => {
  it("protects shared search state while permitting editable copies", () => {
    const current = new ReadonlyURLSearchParams("?filter=active");
    const next = new URLSearchParams(current);
    next.set("filter", "inactive");
    expect(current.get("filter")).toBe("active");
    expect(() => current.delete()).toThrow(TypeError);
  });

  it("preserves opaque URL values and duplicate keys across a search round trip", () => {
    const raw = "?id=001&tag=one&tag=two&ok=true&name=ملعب&token=a%2Bb%3D&empty=&constructor=x";
    const parsed = parseSearch(raw);
    expect(parsed).toEqual({
      id: "001",
      tag: ["one", "two"],
      ok: "true",
      name: "ملعب",
      token: "a+b=",
      empty: "",
      constructor: "x",
    });
    expect(parseSearch(stringifySearch(parsed))).toEqual(parsed);
    expect(stringifySearch({})).toBe("");
  });

  it("resolves same-origin URLs, external links and unsafe schemes separately", () => {
    expect(resolveHref("#details", "/account?tab=2")).toMatchObject({
      external: false,
      to: "/account",
      search: { tab: "2" },
      hash: "details",
    });
    expect(resolveHref("https://docs.scripe.org/guide", "/")).toEqual({
      external: true,
      href: "https://docs.scripe.org/guide",
    });
    expect(resolveHref("data:text/plain,test", "/")).toBeNull();
    expect(resolveHref("https://[", "/")).toBeNull();
  });

  it("navigates and restores browser history with real TanStack state", async () => {
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    let actions!: AppRouterInstance;
    function Destination() {
      actions = useRouter();
      const params = useParams();
      const query = useSearchParams();
      return <span>{[usePathname(), params.id, ...query.getAll("filter")].join(" ")}</span>;
    }
    const root = createRootRoute();
    const start = createRoute({
      getParentRoute: () => root,
      path: "/",
      component: () => (
        <Link href="/roles/007?filter=a&filter=b#members" prefetch={false}>
          Roles
        </Link>
      ),
    });
    const roles = createRoute({
      getParentRoute: () => root,
      path: "roles/$id",
      component: Destination,
    });
    const router = createRouter({
      routeTree: root.addChildren([start, roles]),
      history: createMemoryHistory({ initialEntries: ["/"] }),
      parseSearch,
      stringifySearch,
    });
    render(<RouterProvider router={router} />);
    fireEvent.click(await screen.findByRole("link", { name: "Roles" }));
    expect(await screen.findByText("/roles/007 007 a b")).toBeInTheDocument();
    expect(router.state.location.hash).toBe("members");
    const previous = actions;
    act(() => actions.replace("?filter=active", { scroll: false }));
    expect(await screen.findByText("/roles/007 007 active")).toBeInTheDocument();
    expect(actions).toBe(previous);
    act(() => actions.push("/roles/99"));
    await waitFor(() => expect(router.state.location.pathname).toBe("/roles/99"));
    act(() => actions.back());
    expect(await screen.findByText("/roles/007 007 active")).toBeInTheDocument();
    act(() => actions.back());
    expect(await screen.findByRole("link", { name: "Roles" })).toBeInTheDocument();
    scroll.mockRestore();
  });

  it("renders direct image URLs with fill and priority semantics", () => {
    render(<Image src="/brand/app-logo.svg" alt="SCRIPE" priority unoptimized fill />);
    const logo = screen.getByAltText("SCRIPE");
    expect(logo).toHaveAttribute("src", "/brand/app-logo.svg");
    expect(logo).toHaveStyle({ position: "absolute", width: "100%", height: "100%" });
    expect(logo).toHaveAttribute("loading", "eager");
    expect(logo).toHaveAttribute("fetchpriority", "high");
    expect(logo).not.toHaveAttribute("unoptimized");
  });

  it("supports named and default lazy exports, typed props and loading placeholders", async () => {
    const title = ({ name }: { name: string }) => <span>{name}</span>;
    const Named = dynamic(async () => title, { ssr: false, loading: () => <span>Pending</span> });
    const Default = dynamic(async () => ({ default: title }));
    render(
      <>
        <Named name="Academy" />
        <Default name="Venue" />
      </>,
    );
    expect(screen.getByText("Pending")).toBeInTheDocument();
    expect(await screen.findByText("Academy")).toBeInTheDocument();
    expect(await screen.findByText("Venue")).toBeInTheDocument();
  });
});
