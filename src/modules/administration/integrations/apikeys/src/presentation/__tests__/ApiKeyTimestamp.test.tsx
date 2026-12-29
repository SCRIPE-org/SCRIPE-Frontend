import { fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { ApiKeyTimestamp, useApiKeyTimeFormat } from "../components/ApiKeyTimestamp";

const locale = vi.hoisted(() => ({ language: "en" }));
vi.mock("@core/providers/i18n-provider", () => ({ useI18n: () => locale }));

function Sample({ value }: { value: string }) {
  const format = useApiKeyTimeFormat();
  return <ApiKeyTimestamp value={value} format={format} />;
}

const preference = STORAGE_KEYS.PREF_TIMEZONE;
function setPreference(zone: string) {
  vi.mocked(localStorage.getItem).mockImplementation((key) => (key === preference ? zone : null));
}

afterEach(() => {
  vi.mocked(localStorage.getItem).mockReset();
  locale.language = "en";
});

describe("API key timestamps", () => {
  it("shows the operating date and offset across midnight and retains the original UTC instant", () => {
    setPreference("Asia/Kathmandu");
    const { container } = render(<Sample value="2026-02-01T22:40:21.123" />);
    const time = container.querySelector("time")!;
    expect(time).toHaveAttribute("datetime", "2026-02-01T22:40:21.123Z");
    expect(time.title).toContain("Asia/Kathmandu");
    expect(time.title).toContain("2026-02-01T22:40:21.123Z");
    expect(time).toHaveTextContent("Feb 2, 2026");
    expect(time).toHaveTextContent("4:25:21 AM GMT+5:45");
  });

  it("distinguishes the repeated local hour by offset", () => {
    setPreference("America/New_York");
    const { container } = render(
      <>
        <Sample value="2026-11-01T05:30:00Z" />
        <Sample value="2026-11-01T06:30:00Z" />
      </>,
    );
    const times = container.querySelectorAll("time");
    expect(times[0]).toHaveTextContent("1:30:00 AM GMT-4");
    expect(times[1]).toHaveTextContent("1:30:00 AM GMT-5");
  });

  it("uses the SCRIPE Arabic locale with Latin digits and updates on a changed preference", () => {
    locale.language = "ar";
    setPreference("UTC");
    const { container } = render(<Sample value="2026-02-01T22:40:21Z" />);
    const time = container.querySelector("time")!;
    expect(time.textContent?.replaceAll("\u200f", "")).toContain("01/02/2026");
    setPreference("Asia/Riyadh");
    fireEvent(window, new StorageEvent("storage", { key: preference }));
    expect(time.textContent?.replaceAll("\u200f", "")).toContain("02/02/2026");
    expect(time).toHaveTextContent("1:40:21");
    expect(time).toHaveAttribute("datetime", "2026-02-01T22:40:21.000Z");
  });

  it.each(["invalid", "blocked"])(
    "falls back to browser time when the preference is %s",
    (mode) => {
      if (mode === "blocked") {
        vi.mocked(localStorage.getItem).mockImplementation(() => {
          throw new Error("Blocked");
        });
      } else {
        setPreference("nonsense");
      }
      const { container } = render(<Sample value="2026-02-01T22:40:21+02:00" />);
      const time = container.querySelector("time")!;
      expect(time.title).toContain(Intl.DateTimeFormat().resolvedOptions().timeZone);
      expect(time).toHaveAttribute("datetime", "2026-02-01T20:40:21.000Z");
    },
  );
  it("does not invent an instant for invalid input", () => {
    const { container } = render(<Sample value="invalid" />);
    expect(container.querySelector("time")).toBeNull();
    expect(container).toHaveTextContent("—");
  });
});
