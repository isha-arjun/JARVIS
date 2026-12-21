import { describe, expect, it } from "vitest";
import { shouldPromptEmailVerification } from "./authVerification";

describe("email verification sign-in handling", () => {
  it("prompts for an email code when sign-in is blocked with 403", () => {
    expect(shouldPromptEmailVerification({ status: 403 })).toBe(true);
  });

  it("does not treat invalid credentials or unrelated errors as verification requests", () => {
    expect(shouldPromptEmailVerification({ status: 401 })).toBe(false);
    expect(shouldPromptEmailVerification({ status: 500 })).toBe(false);
    expect(shouldPromptEmailVerification(null)).toBe(false);
  });
});
