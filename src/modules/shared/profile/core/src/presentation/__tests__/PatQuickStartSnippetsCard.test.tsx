import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { en } from "../../../locales/profile.en";
import { ar } from "../../../locales/profile.ar";
import { PatQuickStartSnippetsCard } from "../sections/integrations/PatQuickStartSnippetsCard";

function translate(key: string) {
  return key;
}

describe("PatQuickStartSnippetsCard URL provenance", () => {
  const writeText = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    writeText.mockClear();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
  });

  it("excludes fabricated hosts and nonexistent SDK imports across every client tab", () => {
    render(<PatQuickStartSnippetsCard t={translate} tokenPrefix="scr_pat_demo" />);
    expect(screen.getByText("profile.integrations.quickStartUrlHint")).toBeVisible();
    expect(screen.getByText("scr_pat_demo")).toBeVisible();

    for (const tabLabel of ["cURL", "PowerShell", "Node.js", ".NET 10"]) {
      const trigger = screen.getByRole("tab", { name: tabLabel });
      fireEvent.mouseDown(trigger);
      fireEvent.click(trigger);
      const code = screen.getByRole("tabpanel").querySelector("code")?.textContent ?? "";
      expect(code).not.toContain("api.scripe.org");
      expect(code).not.toContain("@scripe/sdk");
      expect(code).not.toContain("scr_pat_demo");
      expect(code).toContain("SCRIPE_API_URL");
      expect(code).toContain("SCRIPE_PAT");
      expect(code.toLowerCase()).toContain("https");
    }
  });

  it("copies only the runtime-placeholder snippet without secret material", async () => {
    render(<PatQuickStartSnippetsCard t={translate} tokenPrefix="scr_pat_demo" />);
    const trigger = screen.getByRole("tab", { name: "Node.js" });
    fireEvent.mouseDown(trigger);
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: "profile.common.copy" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    const copied = writeText.mock.calls[0][0] as string;
    expect(copied).toContain("process.env.SCRIPE_API_URL");
    expect(copied).toContain("process.env.SCRIPE_PAT");
    expect(copied).not.toContain("scr_pat_demo");
    expect(copied).not.toContain("api.scripe.org");
    expect(copied).not.toContain("@scripe/sdk");
  });

  it("defines bilingual quick-start provenance keys with EN/AR parity", () => {
    expect(en.profile.integrations.quickStartUrlHint).toMatch(/SCRIPE_API_URL/);
    expect(ar.profile.integrations.quickStartUrlHint).toMatch(/SCRIPE_API_URL/);
    expect(en.profile.integrations.quickStartPrefixHint).toBeTruthy();
    expect(ar.profile.integrations.quickStartPrefixHint).toBeTruthy();
  });
});
