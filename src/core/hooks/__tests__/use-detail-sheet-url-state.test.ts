import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useDetailSheetUrlState } from "../use-detail-sheet-url-state";

const pushMock = vi.fn();
const replaceMock = vi.fn();
let currentQuery = "";

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
  }),
  usePathname: () => "/academy/enrollments",
  useSearchParams: () => new URLSearchParams(currentQuery),
}));

describe("useDetailSheetUrlState", () => {
  beforeEach(() => {
    pushMock.mockClear();
    replaceMock.mockClear();
    currentQuery = "";
  });

  it("reads initial selectedId from URL and preserves unrelated params on open/close", () => {
    currentQuery = "status=Active&page=2";
    const { result, rerender } = renderHook(() => useDetailSheetUrlState());

    expect(result.current.selectedId).toBeNull();
    expect(result.current.isOpen).toBe(false);

    act(() => {
      result.current.open("enc-123");
    });

    expect(pushMock).toHaveBeenCalledWith(
      "/academy/enrollments?status=Active&page=2&selected=enc-123",
      { scroll: false },
    );

    // Simulate TanStack Router navigation + browser back
    currentQuery = "status=Active&page=2&selected=enc-123";
    rerender();
    expect(result.current.selectedId).toBe("enc-123");
    expect(result.current.isOpen).toBe(true);

    // Clicking same id does not push duplicate history
    pushMock.mockClear();
    act(() => {
      result.current.open("enc-123");
    });
    expect(pushMock).not.toHaveBeenCalled();

    // Closing removes only the selected param
    act(() => {
      result.current.onOpenChange(false);
    });
    expect(pushMock).toHaveBeenCalledWith("/academy/enrollments?status=Active&page=2", {
      scroll: false,
    });
  });

  it("supports custom paramName and reflects browser-back clearing", () => {
    currentQuery = "invoiceId=inv-42";
    const { result, rerender } = renderHook(() =>
      useDetailSheetUrlState({ paramName: "invoiceId" }),
    );

    expect(result.current.selectedId).toBe("inv-42");
    expect(result.current.isOpen).toBe(true);

    // Browser back pops query string
    currentQuery = "";
    rerender();
    expect(result.current.selectedId).toBeNull();
    expect(result.current.isOpen).toBe(false);
  });

  it("allows closing when defaultSelectedId is set and does not snap back after URL param clears", () => {
    const { result, rerender } = renderHook(() =>
      useDetailSheetUrlState({ defaultSelectedId: "default-1" }),
    );

    expect(result.current.selectedId).toBe("default-1");
    expect(result.current.isOpen).toBe(true);

    // Close without ?selected= in URL -> immediately dismisses
    act(() => {
      result.current.onOpenChange(false);
    });
    expect(result.current.selectedId).toBeNull();
    expect(result.current.isOpen).toBe(false);
    expect(pushMock).not.toHaveBeenCalled();

    // Re-open explicit item -> URL updates, then close clears URL without snapping back to default-1
    act(() => {
      result.current.open("item-2");
    });
    expect(pushMock).toHaveBeenCalledWith("/academy/enrollments?selected=item-2", {
      scroll: false,
    });
    currentQuery = "selected=item-2";
    rerender();
    expect(result.current.selectedId).toBe("item-2");

    act(() => {
      result.current.close();
    });
    expect(pushMock).toHaveBeenCalledWith("/academy/enrollments", { scroll: false });
    currentQuery = "";
    rerender();
    expect(result.current.selectedId).toBeNull();
    expect(result.current.isOpen).toBe(false);
  });
});
