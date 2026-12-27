import { describe, it, expect } from "vitest";
import { User, type UserData } from "./User";

describe("User Domain Entity - Guardian Protection & Modifiability", () => {
  const baseData: UserData = {
    id: "user-1",
    username: "opsuser",
    isActive: true,
    createdAt: "2026-10-17T00:00:00Z",
    modifiedAt: "2026-10-17T00:00:00Z",
  };

  it("should have hasGuardianProtection = true when isProtected = true", () => {
    const user = new User({
      ...baseData,
      username: "superadmin",
      isSuperUser: true,
      isProtected: true,
      canModify: false,
    });

    expect(user.isProtected).toBe(true);
    expect(user.hasGuardianProtection).toBe(true);
    expect(user.canModify).toBe(false);
  });

  it("should have hasGuardianProtection = false for non-protected user even if canModify is false", () => {
    const user = new User({
      ...baseData,
      username: "auditor",
      isSuperUser: false,
      isProtected: false,
      canModify: false,
    });

    expect(user.isProtected).toBe(false);
    expect(user.hasGuardianProtection).toBe(false);
    expect(user.canModify).toBe(false);
  });

  it("should allow regular platform operators to have isProtected = false and canModify = true", () => {
    const user = new User({
      ...baseData,
      username: "platformsupport",
      isSuperUser: false,
      isProtected: false,
      canModify: true,
    });

    expect(user.isProtected).toBe(false);
    expect(user.hasGuardianProtection).toBe(false);
    expect(user.canModify).toBe(true);
  });

  it("should properly identify protected tenant user with shield protection", () => {
    const user = new User({
      ...baseData,
      username: "ahly.user",
      tenantId: "tenant-123",
      isSuperUser: false,
      isProtected: true,
      canModify: false,
    });

    expect(user.isProtected).toBe(true);
    expect(user.hasGuardianProtection).toBe(true);
    expect(user.isSuperUser).toBe(false);
    expect(user.tenantId).toBe("tenant-123");
  });
});
