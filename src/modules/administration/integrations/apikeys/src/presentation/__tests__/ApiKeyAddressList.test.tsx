import "@testing-library/jest-dom/vitest";
import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiKeyAddressList } from "../components/ApiKeyAddressList";
import { normalizeApiKeyAddresses, validateApiKeyAddresses } from "../viewmodels/apiKeyAddresses";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    direction: "ltr",
    t: (key: string, params?: { address?: string }) =>
      params?.address ? key + " " + params.address : key,
  }),
}));

afterEach(cleanup);

describe("API key address transport", () => {
  it.each([
    "",
    "192.0.2.1",
    "192.0.2.1/32",
    "0.0.0.0/0",
    "2001:db8::/48",
    "::1/128",
    "::ffff:192.0.2.1",
  ])("accepts %s", (value) => {
    expect(validateApiKeyAddresses(value)).toBeNull();
  });
  it.each([
    "192.0.2",
    "127.1",
    "010.0.0.1",
    "192.0.2.256",
    "192.0.2.1:80",
    "api.example",
    "::/129",
    "2001:db8::/64.5",
    "::/NaN",
    "2001:::1",
    "10.0.0.0/-1",
    "127.0.0.1/33",
    "10.0.0.1,",
    ",::1",
    "192.0.2.1,,::1",
  ])("rejects %s", (value) => {
    expect(validateApiKeyAddresses(value)).toBe("addressInvalid");
  });
  it("retains order and exact IP spelling and rejects duplicates", () => {
    expect(normalizeApiKeyAddresses(" 2001:DB8::1 , 192.0.2.0/24 ")).toBe(
      "2001:DB8::1,192.0.2.0/24",
    );
    expect(validateApiKeyAddresses("192.0.2.1, 192.0.2.1")).toBe("addressDuplicate");
  });
  it("normalizes line breaks the same way as pasted lists", () => {
    expect(normalizeApiKeyAddresses(" 192.0.2.1, \r\n::1\n")).toBe("192.0.2.1,::1");
  });
  it("counts delimiters and never truncates an overlength list", () => {
    const exact = Array.from({ length: 20 }, (_, i) => "10.0.0." + (i === 0 ? 100 : 10 + i)).join(
      ",",
    );
    expect(exact).toHaveLength(200);
    expect(validateApiKeyAddresses(exact)).toBeNull();
    expect(validateApiKeyAddresses(exact + ",::1")).toBe("addressLength");
  });
});

function mount(value = "") {
  const changed = vi.fn();
  const submit = vi.fn();
  function Host() {
    const [current, setCurrent] = useState(value);
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <ApiKeyAddressList
          value={current}
          onChange={(next) => {
            setCurrent(next);
            changed(next);
          }}
        />
      </form>
    );
  }
  render(<Host />);
  return { field: screen.getByRole("textbox"), changed, submit };
}

describe("API key address list", () => {
  it("explains exact IPv6 matching without rewriting the operator's entry", () => {
    const { field, changed } = mount();
    expect(field).not.toHaveAccessibleDescription(/addressExact/);
    fireEvent.change(field, { target: { value: "2001:DB8::1" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(field).toHaveAccessibleDescription(/addressExact/);
    expect(changed).toHaveBeenLastCalledWith("2001:DB8::1");
    fireEvent.click(screen.getByRole("button", { name: /addressRemove/ }));
    fireEvent.change(field, { target: { value: "2001:DB8::1/128" } });
    expect(field).not.toHaveAccessibleDescription(/addressExact/);
  });
  it("exposes pending text immediately, adds with Enter and never submits the parent form", () => {
    const { field, changed, submit } = mount("192.0.2.1");
    fireEvent.change(field, { target: { value: "2001:db8::2" } });
    expect(changed).toHaveBeenLastCalledWith("192.0.2.1,2001:db8::2");
    expect(fireEvent.keyDown(field, { key: "Enter" })).toBe(false);
    expect(field).toHaveValue("");
    expect(submit).not.toHaveBeenCalled();
    expect(screen.getByText("2001:db8::2")).toBeVisible();
    fireEvent.change(field, { target: { value: "198.51.100.2" } });
    fireEvent.click(screen.getByRole("button", { name: "apikeys.guide.addressRemove 192.0.2.1" }));
    expect(changed).toHaveBeenLastCalledWith("2001:db8::2,198.51.100.2");
    expect(field).toHaveValue("198.51.100.2");
    expect(field).toHaveFocus();
  });
  it("retains a malformed paste for correction and adds the whole corrected list", () => {
    const { field, changed, submit } = mount();
    fireEvent.paste(field, { clipboardData: { getData: () => "192.0.2.1\r\n2001:db8::/129" } });
    expect(screen.getByRole("alert")).toHaveTextContent("apikeys.guide.addressInvalid");
    expect(field).toHaveValue("192.0.2.1,2001:db8::/129");
    expect(changed).toHaveBeenLastCalledWith("192.0.2.1,2001:db8::/129");
    fireEvent.change(field, { target: { value: "192.0.2.1,2001:db8::/48" } });
    fireEvent.click(screen.getByRole("button", { name: "apikeys.guide.addressAdd" }));
    expect(changed).toHaveBeenLastCalledWith("192.0.2.1,2001:db8::/48");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(submit).not.toHaveBeenCalled();
  });
  it("pastes multiple addresses and protects a duplicate from silent loss", () => {
    const { field, changed } = mount();
    fireEvent.paste(field, {
      clipboardData: { getData: () => "192.0.2.1، 2001:db8::1\n203.0.113.0/24\n" },
    });
    expect(changed).toHaveBeenLastCalledWith("192.0.2.1,2001:db8::1,203.0.113.0/24");
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    fireEvent.change(field, { target: { value: "192.0.2.1" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(field).toHaveValue("192.0.2.1");
    expect(screen.getByRole("alert")).toHaveTextContent("apikeys.guide.addressDuplicate");
  });
  it("shows the edit guidance and disables all operations while saving", () => {
    render(
      <ApiKeyAddressList
        value="::1"
        id="ip-whitelist"
        hint="Editing"
        onChange={vi.fn()}
        disabled
      />,
    );
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription(/Editing/);
    expect(screen.getByRole("textbox")).toBeDisabled();
    for (const button of screen.getAllByRole("button")) expect(button).toBeDisabled();
  });
});
