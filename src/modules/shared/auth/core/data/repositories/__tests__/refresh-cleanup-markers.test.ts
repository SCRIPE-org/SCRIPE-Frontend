import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RefreshCleanupMarkers } from "../RefreshCleanupMarkers";

const state = vi.hoisted(() => ({ generation: 1, kind: "transient" }));
vi.mock("@core/auth/session-refresh-coordinator", () => ({
  getSessionAuthGeneration: () => state.generation,
  getLastRefreshOutcome: () => ({ kind: state.kind }),
}));

describe("refresh cleanup markers", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    state.generation = 1;
    state.kind = "transient";
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  it("suppresses cleanup only once and only in its own repository", () => {
    const markers = new RefreshCleanupMarkers();
    markers.enqueue("transient");
    expect(new RefreshCleanupMarkers().consume()).toBe(false);
    expect(markers.consume()).toBe(true);
    expect(markers.consume()).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("preserves FIFO order and never hides a revoked session behind a transient failure", () => {
    const markers = new RefreshCleanupMarkers();
    markers.enqueue("superseded");
    markers.enqueue("transient");
    state.kind = "terminal_revoked";
    expect(markers.consume()).toBe(true);
    expect(markers.consume()).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("retains only superseded calls after a successful refresh", () => {
    const markers = new RefreshCleanupMarkers();
    markers.enqueue("transient");
    markers.enqueue("superseded");
    markers.clearTransient();
    state.kind = "terminal_revoked";
    expect(markers.consume()).toBe(true);
    expect(markers.consume()).toBe(false);
  });
  it("discards obsolete markers when the session changes", () => {
    const markers = new RefreshCleanupMarkers();
    markers.enqueue("superseded");
    state.generation++;
    expect(markers.consume()).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("allows forced sign-out and cancels every outstanding timer", () => {
    const markers = new RefreshCleanupMarkers();
    markers.enqueue("superseded");
    markers.enqueue("transient");
    expect(markers.consume(true)).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
    expect(markers.consume()).toBe(false);
  });
  it("does not suppress cleanup for callers opting out", () => {
    const markers = new RefreshCleanupMarkers();
    markers.enqueue("transient", true);
    expect(vi.getTimerCount()).toBe(0);
    expect(markers.consume()).toBe(false);
  });
  it("expires unconsumed markers at the next timer turn", () => {
    const markers = new RefreshCleanupMarkers();
    markers.enqueue("superseded");
    vi.advanceTimersByTime(0);
    expect(markers.consume()).toBe(false);
  });
});
