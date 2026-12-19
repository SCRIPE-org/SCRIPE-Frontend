import { Link as RouterLink, useLocation, useRouter } from "@tanstack/react-router";
import type { ComponentPropsWithRef } from "react";
import { resolveHref } from "./navigation";

type LinkProps = ComponentPropsWithRef<"a"> & {
  href: string;
  replace?: boolean;
  prefetch?: boolean;
  scroll?: boolean;
};

function RoutedLink({ href, replace, prefetch, scroll, ...props }: LinkProps) {
  const current = useLocation({
    select: (location) => (href.startsWith("/") ? "/" : location.href),
  });
  const target = resolveHref(href, current);
  if (!target) return <a {...props}>{props.children}</a>;
  if (target.external)
    return (
      <a {...props} href={target.href}>
        {props.children}
      </a>
    );
  return (
    <RouterLink
      {...props}
      to={target.to}
      search={target.search}
      hash={target.hash}
      replace={replace}
      resetScroll={scroll}
      preload={prefetch === false ? false : "intent"}
      activeProps={{}}
    />
  );
}

export default function Link({ replace, prefetch, scroll, ...props }: LinkProps) {
  const router = useRouter({ warn: false });
  // Allow native navigation for downloads, new windows and isolated Storybook renders.
  if (!router || props.download || (props.target && props.target !== "_self")) {
    return <a {...props}>{props.children}</a>;
  }
  return <RoutedLink {...props} replace={replace} prefetch={prefetch} scroll={scroll} />;
}
