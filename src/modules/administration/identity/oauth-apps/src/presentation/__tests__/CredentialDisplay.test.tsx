import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { GeneratedSecretAlert } from "../components/GeneratedSecretAlert";
import { NewSecretDialog } from "../components/NewSecretDialog";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, dir: "rtl", isRtl: true }),
}));

const credential = { id: "record", clientId: "public-identifier", secret: "illustrative-value" };

it("keeps the one-time detail readable in RTL with only a view details action", () => {
  const clear = vi.fn();
  render(<GeneratedSecretAlert generatedSecret={credential} isCreateMode onClear={clear} />);
  expect(screen.getByText(credential.secret).getAttribute("dir")).toBe("ltr");
  expect(screen.getAllByRole("button")).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "oauthApps.viewDetails" }));
  expect(clear).toHaveBeenCalledOnce();
});

it("allows clipboard access only for the public client ID and clears the dialog on dismissal", () => {
  const copy = vi.fn();
  const close = vi.fn();
  render(
    <NewSecretDialog
      generatedSecret={credential}
      copiedField={null}
      copyToClipboard={copy}
      onClose={close}
    />,
  );
  expect(screen.getByText(credential.secret).getAttribute("dir")).toBe("ltr");
  expect(screen.queryByRole("button", { name: "oauthApps.copySecret" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "oauthApps.copyClientId" }));
  expect(copy).toHaveBeenCalledExactlyOnceWith(credential.clientId, "dialog-clientId");
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  expect(close).toHaveBeenCalled();
});
