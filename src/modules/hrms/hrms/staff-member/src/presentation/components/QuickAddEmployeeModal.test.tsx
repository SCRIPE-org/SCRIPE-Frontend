import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { QuickAddEmployeeModal } from "./QuickAddEmployeeModal";

let mockLang: "en" | "ar" = "en";
const pushMock = vi.fn();

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@core/routing/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => "tenant-qa",
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: mockLang,
    direction: mockLang === "ar" ? "rtl" : "ltr",
    t: (key: string) => key,
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    calendarStyle: "default",
    datePickerStyle: "default",
    borderRadius: "default",
    inputStyle: "default",
    buttonStyle: "default",
    animationLevel: "default",
  }),
}));

vi.mock("@core/ui/forms/branch-department-selector", () => ({
  BranchDepartmentSelector: ({
    branches,
    branchId,
    onBranchChange,
  }: {
    branches: Array<{ id: string; name: string }>;
    branchId: string;
    onBranchChange: (id: string) => void;
  }) => (
    <div>
      <label htmlFor="mock-branch">Branch</label>
      <select
        id="mock-branch"
        value={branchId}
        onChange={(e) => onBranchChange(e.target.value)}
      >
        <option value="">Select</option>
        {branches.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
          </option>
        ))}
      </select>
    </div>
  ),
}));

vi.mock("@core/ui/popover", () => ({
  Popover: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PopoverTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PopoverContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@core/ui/command", () => ({
  Command: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CommandInput: () => <input />,
  CommandList: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CommandEmpty: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CommandGroup: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CommandItem: ({ children, onSelect }: { children: React.ReactNode; onSelect?: () => void }) => (
    <button type="button" onClick={onSelect}>
      {children}
    </button>
  ),
}));

if (typeof Element.prototype.scrollIntoView !== "function") {
  Element.prototype.scrollIntoView = () => {};
}

function renderModal(onCreateEmployee = vi.fn().mockResolvedValue("emp-new-id")) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return {
    onCreateEmployee,
    ...render(
      <QueryClientProvider client={queryClient}>
        <QuickAddEmployeeModal
          isOpen
          onClose={vi.fn()}
          branchOptions={[{ id: "branch-1", name: "Main Branch" }]}
          jobDefinitionOptions={[]}
          jobGradeOptions={[]}
          managerOptions={[]}
          onCreateEmployee={onCreateEmployee}
        />
      </QueryClientProvider>,
    ),
  };
}

describe("QuickAddEmployeeModal — Hire Date & Egyptian Phone normalization", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 25, 1, 30, 0));
    mockLang = "en";
    pushMock.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("displays hire date as DD/MM/YYYY in EN (local civil day, not UTC shift or DD-MMM-YYYY) and submits UTC-midnight ISO", async () => {
    const { onCreateEmployee } = renderModal();

    const dateTrigger = screen.getByRole("combobox", { name: /staffMember\.quickAdd\.hireDate/i });
    expect(dateTrigger).toHaveTextContent("25/12/2026");
    expect(dateTrigger.textContent).not.toMatch(/Dec/i);
    expect(dateTrigger.textContent).not.toBe("12/25/2026");

    // Open DatePicker calendar and pick the 28th
    fireEvent.click(dateTrigger);
    const day28 = screen
      .getAllByRole("gridcell")
      .find(
        (cell) => !cell.hasAttribute("data-other-month") && cell.getAttribute("data-day") === "28",
      );
    expect(day28).toBeTruthy();
    fireEvent.click(day28!);
    expect(dateTrigger).toHaveTextContent("28/12/2026");

    fireEvent.change(screen.getByPlaceholderText("staffMember.quickAdd.fullNamePlaceholder"), {
      target: { value: "Karim Hassan" },
    });
    fireEvent.change(screen.getByLabelText("Branch"), { target: { value: "branch-1" } });
    fireEvent.click(screen.getByRole("button", { name: "staffMember.quickAdd.submit" }));

    await waitFor(() => expect(onCreateEmployee).toHaveBeenCalledTimes(1));
    const payload = onCreateEmployee.mock.calls[0][0] as Record<string, unknown>;
    expect(payload.hireDate).toBe("2026-12-28T00:00:00.000Z");
  });

  it("displays Arabic DD/MM/YYYY hire date in AR mode", () => {
    mockLang = "ar";
    renderModal();

    const dateTrigger = screen.getByRole("combobox", { name: /staffMember\.quickAdd\.hireDate/i });
    const expected = new Intl.DateTimeFormat("ar-EG", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(2026, 11, 25));
    expect(dateTrigger).toHaveTextContent(expected);
  });

  it.each(["01012345678", "01112345678", "01212345678", "01512345678"])(
    "accepts Egyptian mobile %s with 11/11 counter and submits canonical E.164 without double trunk zero",
    async (localMobile) => {
      const { onCreateEmployee } = renderModal();

      fireEvent.change(screen.getByPlaceholderText("staffMember.quickAdd.fullNamePlaceholder"), {
        target: { value: "Ahmed Ali" },
      });
      fireEvent.change(screen.getByLabelText("Branch"), { target: { value: "branch-1" } });

      const phoneInput = screen.getByPlaceholderText("staffMember.quickAdd.phonePlaceholder");
      fireEvent.change(phoneInput, { target: { value: localMobile } });

      expect(screen.getByText("11/11")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "staffMember.quickAdd.submit" }));

      await waitFor(() => expect(onCreateEmployee).toHaveBeenCalledTimes(1));
      const payload = onCreateEmployee.mock.calls[0][0] as Record<string, unknown>;
      const expectedE164 = `+20${localMobile.slice(1)}`;
      expect(payload.phone).toBe(expectedE164);
      expect(String(payload.phone)).not.toMatch(/^\+200/);
    },
  );

  it("blocks invalid Egyptian prefix 01312345678 and shows validation error without submitting", async () => {
    const { onCreateEmployee } = renderModal();

    fireEvent.change(screen.getByPlaceholderText("staffMember.quickAdd.fullNamePlaceholder"), {
      target: { value: "Ahmed Ali" },
    });
    fireEvent.change(screen.getByLabelText("Branch"), { target: { value: "branch-1" } });

    const phoneInput = screen.getByPlaceholderText("staffMember.quickAdd.phonePlaceholder");
    fireEvent.change(phoneInput, { target: { value: "01312345678" } });
    fireEvent.click(screen.getByRole("button", { name: "staffMember.quickAdd.submit" }));

    await waitFor(() => expect(screen.getByText(/010, 011, 012, and 015/i)).toBeInTheDocument());
    expect(onCreateEmployee).not.toHaveBeenCalled();
  });
});
