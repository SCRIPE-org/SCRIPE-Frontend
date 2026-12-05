import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PhoneInput } from "./phone-input";

let mockLang: "en" | "ar" = "ar";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: mockLang,
    direction: mockLang === "ar" ? "rtl" : "ltr",
    t: (key: string, fallback?: string) => fallback ?? key,
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    locale: { defaultCountry: "EG" },
  }),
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

describe("PhoneInput (UAT-001 Egyptian trunk zero & RTL LTR parity)", () => {
  beforeEach(() => {
    mockLang = "ar";
  });

  it("preserves trunk 0 when typing 01098765432 in Arabic RTL, displays 11/11 counter and emits +201098765432", () => {
    const onChange = vi.fn();
    const Wrapper = () => {
      const [val, setVal] = React.useState("");
      return (
        <PhoneInput
          value={val}
          defaultCountry="EG"
          aria-label="phone"
          onChange={(next) => {
            setVal(next);
            onChange(next);
          }}
        />
      );
    };

    const { container } = render(<Wrapper />);
    const phoneContainer = container.querySelector(".PhoneInput");
    expect(phoneContainer?.getAttribute("dir")).toBe("ltr");

    const input = screen.getByLabelText("phone") as HTMLInputElement;
    expect(input.getAttribute("dir")).toBe("ltr");

    fireEvent.change(input, { target: { value: "01098765432" } });

    expect(onChange).toHaveBeenLastCalledWith("+201098765432");
    expect(input.value.replace(/\D/g, "")).toBe("01098765432");
    expect(screen.getByText("11/11")).toBeTruthy();
  });

  it("handles pasting +201098765432 and 00201098765432 without losing leading zero", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <PhoneInput value="" defaultCountry="EG" aria-label="phone" onChange={onChange} />,
    );

    const input = screen.getByLabelText("phone") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "+201098765432" } });
    expect(onChange).toHaveBeenLastCalledWith("+201098765432");

    rerender(
      <PhoneInput
        value="+201098765432"
        defaultCountry="EG"
        aria-label="phone"
        onChange={onChange}
      />,
    );
    expect(input.value.replace(/\D/g, "")).toBe("01098765432");
    expect(screen.getByText("11/11")).toBeTruthy();

    fireEvent.change(input, { target: { value: "00201098765439" } });
    expect(onChange).toHaveBeenLastCalledWith("+201098765439");
  });

  it("detects non-Egyptian international prefix (+966501234567) cleanly", () => {
    const onChange = vi.fn();
    render(<PhoneInput value="" defaultCountry="EG" aria-label="phone" onChange={onChange} />);

    const input = screen.getByLabelText("phone") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "+966501234567" } });
    expect(onChange).toHaveBeenLastCalledWith("+966501234567");
  });
});
