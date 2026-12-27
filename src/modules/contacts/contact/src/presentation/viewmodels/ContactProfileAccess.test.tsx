import { it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useContactProfileViewModel } from "./useContactProfileViewModel";

const ctx = vi.hoisted(() => ({
  scope: "first",
  denied: new Set<string>(),
  success: vi.fn(),
  error: vi.fn(),
}));
const repo = vi.hoisted(() => ({
  getProfile: vi.fn(async (id: string) => ({
    id,
    contact: { type: id === "org" ? "Organization" : "Person" },
    relationships: id === "a" ? [{ sourceContactId: "a", targetContactId: "other" }] : [],
    mergeCandidates: [{ primaryContactId: id, duplicateContactId: "private" }],
  })),
  getById: vi.fn(async (id: string) => ({ displayName: id, type: "Person" })),
  removeContactPoint: vi.fn(async () => {}),
  removeRole: vi.fn(async () => {}),
  removeRelationship: vi.fn(async () => {}),
  updateContactPoint: vi.fn(async () => {}),
}));
vi.mock("../../../../di", () => ({ getContactsContainer: () => ({ contactRepository: repo }) }));
vi.mock("@core/cache", () => ({
  useModuleQueryScope: () => ({ tenantScope: ctx.scope, isScopeReady: true }),
}));
vi.mock("@core/hooks/use-permission", () => ({
  usePermission: (key: string) => !ctx.denied.has(key),
}));
vi.mock("@core/providers/i18n-provider", () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: ctx.success, error: ctx.error }),
}));
beforeEach(() => {
  vi.clearAllMocks();
  ctx.denied.clear();
  ctx.scope = "first";
});
function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderHook((id: string) => useContactProfileViewModel(id), {
    initialProps: "a",
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
}
it("does not load a profile without contacts.view", async () => {
  ctx.denied.add("contacts.view");
  const { result } = setup();
  await act(async () => {});
  expect(repo.getProfile).not.toHaveBeenCalled();
  expect(result.current.profile).toBeNull();
});
it("does not resolve duplicate names without the candidate permission", async () => {
  ctx.denied.add("merge-candidates.view");
  const { result } = setup();
  await waitFor(() => expect(result.current.relatedContactsMap.other).toBeDefined());
  expect(repo.getById).not.toHaveBeenCalledWith("private");
});
it("discards prior names and rejects an old callback after changing contact", async () => {
  const { result, rerender } = setup();
  await waitFor(() => expect(result.current.relatedContactsMap.other).toBeDefined());
  const remove = result.current.handleRemoveContact;
  rerender("b");
  await waitFor(() => expect(result.current.profile?.id).toBe("b"));
  expect(result.current.relatedContactsMap.other).toBeUndefined();
  await expect(remove("contact")).rejects.toMatchObject({ name: "AbortError" });
  expect(repo.removeContactPoint).not.toHaveBeenCalled();
});
it("rejects edit and delete independently of create access", async () => {
  for (const permission of [
    "contact-points.update",
    "contact-points.delete",
    "contact-roles.delete",
    "contact-relationships.delete",
  ])
    ctx.denied.add(permission);
  const { result } = setup();
  await waitFor(() => expect(result.current.profile).toBeTruthy());
  expect(result.current.permissions.canManageContacts).toBe(true);
  for (const run of [
    () => result.current.handleUpdateContact({ id: "id", type: "Phone", value: "555" }),
    () => result.current.handleRemoveContact("id"),
    () => result.current.handleRemoveRole("id"),
    () => result.current.handleRemoveRelationship("id"),
  ]) {
    await expect(run()).rejects.toMatchObject({ name: "AbortError" });
  }
  expect(repo.updateContactPoint).not.toHaveBeenCalled();
  expect(repo.removeContactPoint).not.toHaveBeenCalled();
  expect(repo.removeRole).not.toHaveBeenCalled();
  expect(repo.removeRelationship).not.toHaveBeenCalled();
});
it("does not show the previous scope's success after a tenant switch", async () => {
  const deferred = Promise.withResolvers<void>();
  repo.removeRole.mockReturnValueOnce(deferred.promise);
  const { result, rerender } = setup();
  await waitFor(() => expect(result.current.profile).toBeTruthy());
  const done = result.current.handleRemoveRole("role");
  await waitFor(() => expect(repo.removeRole).toHaveBeenCalled());
  ctx.scope = "second";
  rerender("a");
  await act(async () => {
    deferred.resolve();
    await done.catch(() => {});
  });
  expect(ctx.success).not.toHaveBeenCalled();
  expect(ctx.error).not.toHaveBeenCalled();
});

it.each([
  ["a", "person-profiles.update"],
  ["org", "organization-profiles.update"],
  ["a", "contacts.update"],
])("requires the canonical edit grant for %s (%s)", async (id, permission) => {
  ctx.denied.add(permission);
  const { result, rerender } = setup();
  rerender(id);
  await waitFor(() => expect(result.current.profile?.id).toBe(id));
  expect(result.current.permissions.canEditContact).toBe(false);
  await expect(result.current.handleUpdateName("New name")).rejects.toMatchObject({
    name: "AbortError",
  });
});
it("keeps person editing available without organization permissions", async () => {
  ctx.denied.add("organization-profiles.update");
  const { result } = setup();
  await waitFor(() => expect(result.current.permissions.canEditContact).toBe(true));
});

it("requests fresh restricted data when role access is revoked", async () => {
  const { result, rerender } = setup();
  await waitFor(() => expect(result.current.profile?.id).toBe("a"));
  expect(repo.getProfile).toHaveBeenCalledWith(
    "a",
    expect.objectContaining({ includeRoles: true }),
  );
  ctx.denied.add("contact-roles.view");
  rerender("a");
  await waitFor(() =>
    expect(repo.getProfile).toHaveBeenCalledWith(
      "a",
      expect.objectContaining({ includeRoles: false }),
    ),
  );
});
