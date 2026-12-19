import { createRootRoute, HeadContent, Outlet } from "@tanstack/react-router";
import RootLayout from "@/app/layout";
import GlobalError from "@/app/global-error";
import NotFound from "@/app/not-found";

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
