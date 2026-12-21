import { describe, expect, it } from "vitest";
import { getVerificationErrorMessage, shouldPromptEmailVerification } from "./authVerification";

describe("email verification sign-in handling", () => {
  it("recognizes Neon Auth's documented 403 sign-in response", () => {
    expect(shouldPromptEmailVerification({ status: 403, message: "Forbidden" })).toBe(true);
  });

  it("recognizes a thrown unverified-email error", () => {
    expect(shouldPromptEmailVerification(new Error("Email not verified"))).toBe(true);
  });

  it("recognizes a provider error code", () => {
    expect(shouldPromptEmailVerification({ code: "EMAIL_NOT_VERIFIED" })).toBe(true);
  });

  it("does not treat invalid credentials, server, or network errors as verification requests", () => {
    expect(shouldPromptEmailVerification({ status: 401, message: "Invalid credentials" })).toBe(false);
    expect(shouldPromptEmailVerification({ status: 500, message: "Server error" })).toBe(false);
    expect(shouldPromptEmailVerification(new Error("Network error"))).toBe(false);
    expect(shouldPromptEmailVerification(null)).toBe(false);
  });
});


describe("verification code error guidance", () => {
  it("explains that only the newest code can be used after an invalid OTP", () => {
    expect(getVerificationErrorMessage(new Error("Invalid OTP"))).toContain("newest email");
  });

  it("preserves useful messages for unrelated verification errors", () => {
    expect(getVerificationErrorMessage(new Error("Service unavailable"))).toBe("Service unavailable");
  });
});
