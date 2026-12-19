import { createRootRoute, HeadContent, Outlet } from "@tanstack/react-router";
import RootLayout from "@/shell/Layout";
import GlobalError from "@/shell/GlobalError";
import NotFound from "@/shell/NotFound";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { title: "SCRIPE" },
      { name: "description", content: "Professional SCRIPE with multi-language support" },
    ],
  }),
  component: Root,
  errorComponent: GlobalError,
  notFoundComponent: NotFound,
});

function Root() {
  return (
    <RootLayout>
      <HeadContent />
      <Outlet />
    </RootLayout>
  );
}
