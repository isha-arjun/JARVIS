import { describe, expect, it } from "vitest";
import { permissionDescriptor, normalizePermissionState } from "./devicePermissions";
import { DEFAULT_WAKE_ENABLED } from "./wakeMode";

describe("wake mode defaults", () => {
  it("starts enabled by default", () => {
    expect(DEFAULT_WAKE_ENABLED).toBe(true);
  });
});

describe("device permission helpers", () => {
  it("maps the user-facing location permission to the browser geolocation descriptor", () => {
    expect(permissionDescriptor("location")).toBe("geolocation");
  });

  it("keeps microphone, camera, and notification descriptors aligned with browser APIs", () => {
    expect(permissionDescriptor("microphone")).toBe("microphone");
    expect(permissionDescriptor("camera")).toBe("camera");
    expect(permissionDescriptor("notifications")).toBe("notifications");
  });

  it("normalizes supported browser permission states and unknown values", () => {
    expect(normalizePermissionState("granted")).toBe("granted");
    expect(normalizePermissionState("denied")).toBe("denied");
    expect(normalizePermissionState("prompt")).toBe("prompt");
    expect(normalizePermissionState("something-new")).toBe("unknown");
  });
});
