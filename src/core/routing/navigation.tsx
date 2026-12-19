import {
  useLocation,
  useParams as useRouteParams,
  useRouter as useTanStackRouter,
} from "@tanstack/react-router";
import { useMemo } from "react";

type Query = Record<string, string | string[]>;

/** Query values are opaque, including tokens, leading zeroes and repeated filter keys. */
export function parseSearch(search: string): Query {
  const result: Query = Object.create(null);
  for (const [key, value] of new URLSearchParams(search)) {
    const existing = result[key];
    if (existing === undefined) result[key] = value;
    else if (Array.isArray(existing)) existing.push(value);
    else result[key] = [existing, value];
  }
  return result;
}

export function stringifySearch(query: Record<string, unknown>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item != null) params.append(key, String(item));
    }
  }
  return params.size ? `?${params}` : "";
}

/** Resolve query-only and hash-only links relative to the current route. */
export function resolveHref(href: string, current: string) {
  let url: URL;
  try {
    url = new URL(href, new URL(current, window.location.origin));
  } catch {
    return null;
  }
  if (!["http:", "https:", "mailto:", "tel:"].includes(url.protocol)) return null;
  if (url.origin !== window.location.origin) return { external: true, href: url.href } as const;
  return {
    external: false,
    to: url.pathname,
    search: parseSearch(url.search),
    hash: url.hash.slice(1),
  } as const;
}

type NavigationOptions = { scroll?: boolean };

export interface AppRouterInstance {
  push(href: string, options?: NavigationOptions): void;
  replace(href: string, options?: NavigationOptions): void;
  back(): void;
  forward(): void;
  refresh(): void;
  prefetch(href: string): void;
}

export function useRouter(): AppRouterInstance {
  const router = useTanStackRouter();
  // Several view models depend on this object in effects. Keep identity stable across navigation.
  return useMemo(() => {
    function navigate(href: string, replace: boolean, options?: NavigationOptions) {
      const target = resolveHref(href, router.state.location.href);
      if (!target) return;
      if (target.external) {
        if (replace) window.location.replace(target.href);
        else window.location.assign(target.href);
        return;
      }
      const { to, search, hash } = target;
      void router.navigate({ to, search, hash, replace, resetScroll: options?.scroll ?? true });
    }
    return {
      push: (href, options) => navigate(href, false, options),
      replace: (href, options) => navigate(href, true, options),
      back: () => router.history.back(),
      forward: () => router.history.forward(),
      refresh: () => void router.invalidate(),
      prefetch(href) {
        const target = resolveHref(href, router.state.location.href);
        if (!target || target.external) return;
        const { to, search, hash } = target;
        void router.preloadRoute({ to, search, hash });
      },
    };
  }, [router]);
}

export function usePathname(): string {
  return useLocation({ select: (location) => location.pathname });
}

function rejectSearchMutation(): never {
  throw new TypeError(
    "Route search parameters are read-only. Create a URLSearchParams copy first.",
  );
}

export class ReadonlyURLSearchParams extends URLSearchParams {
  override append = rejectSearchMutation;
  override delete = rejectSearchMutation;
  override set = rejectSearchMutation;
  override sort = rejectSearchMutation;
}

export function useSearchParams() {
  const search = useLocation({ select: (location) => location.searchStr });
  return useMemo(() => new ReadonlyURLSearchParams(search), [search]);
}

export function useParams() {
  return useRouteParams({ strict: false });
}
