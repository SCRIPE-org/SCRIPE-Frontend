import { expect, test, vi } from "vitest";
import { createLoginVisit } from "./login-visit";

test("a login remount keeps the new session and a later login visit clears it", () => {
  const visit = createLoginVisit();
  let active = "stale";
  const clear = vi.fn(() => {
    active = "";
  });
  visit.enter(clear);
  expect(active).toBe("");
  active = "new";
  visit.resolved("/login/");
  visit.enter(clear);
  expect(active).toBe("new");
  visit.resolved("/hub");
  visit.resolved("/login");
  visit.enter(clear);
  expect(active).toBe("");
  expect(clear).toHaveBeenCalledTimes(2);
});
