import { createFileRoute } from "@tanstack/react-router";
import Page from "@/app/(auth)/sileo-playground/SileoPlaygroundPage";
import Loading from "@/app/(auth)/loading";
import PageError from "@/app/(auth)/error";

export const Route = createFileRoute("/_auth/sileo-playground/")({
  component: Page,
  pendingComponent: Loading,
  errorComponent: PageError,
});
