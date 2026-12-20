import { render, fireEvent, screen } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { GenericSelect } from "../generic-select";

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({ inputStyle: "default" }),
}));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ language: "en", direction: "ltr", t: (key: string) => key }),
}));
const options = [
  { value: "a", label: "Athlete A" },
  { value: "b", label: "Athlete B" },
];

it("sends an ID for single choice", async () => {
  const change = vi.fn();
  render(<GenericSelect aria-label="Athlete" options={options} onValueChange={change} />);
  fireEvent.click(screen.getByLabelText("Athlete"));
  fireEvent.click(await screen.findByText("Athlete A"));
  expect(change).toHaveBeenCalledWith("a");
});
it.each(["multi", "single"] as const)("keeps array values in %s mode", async (type) => {
  const change = vi.fn();
  render(
    <GenericSelect
      aria-label="Roster"
      options={options}
      type={type}
      value={["a"]}
      onValueChange={change}
    />,
  );
  fireEvent.click(screen.getByLabelText("Roster"));
  fireEvent.click(await screen.findByText("Athlete B"));
  expect(change).toHaveBeenCalledWith(["a", "b"]);
});
