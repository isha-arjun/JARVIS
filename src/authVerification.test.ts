import { describe, expect, it } from "vitest";
import { shouldPromptEmailVerification } from "./authVerification";

describe("email verification sign-in handling", () => {
  it("recognizes Neon Auth's thrown unverified-email error", () => {
    expect(shouldPromptEmailVerification(new Error("Email not verified"))).toBe(true);
  });

  it("recognizes an explicit unverified-email error with a status", () => {
    expect(shouldPromptEmailVerification({ status: 403, message: "Email not verified" })).toBe(true);
  });

  it("recognizes a provider error code", () => {
    expect(shouldPromptEmailVerification({ code: "EMAIL_NOT_VERIFIED" })).toBe(true);
  });

  it("does not treat unrelated 403, invalid credentials, or network errors as verification requests", () => {
    expect(shouldPromptEmailVerification({ status: 403, message: "Forbidden" })).toBe(false);
    expect(shouldPromptEmailVerification({ status: 401, message: "Invalid credentials" })).toBe(false);
    expect(shouldPromptEmailVerification({ status: 500, message: "Server error" })).toBe(false);
    expect(shouldPromptEmailVerification(new Error("Network error"))).toBe(false);
    expect(shouldPromptEmailVerification(null)).toBe(false);
  });
});
