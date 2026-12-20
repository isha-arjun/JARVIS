import { describe, expect, it } from "vitest";
import { decryptToken, encryptToken, signOAuthState, verifyOAuthState, safeMessage } from "./gmail";

const key = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";

describe("Gmail connection security helpers", () => {
  it("encrypts and decrypts refresh tokens with authenticated encryption", () => {
    const encrypted = encryptToken("refresh-token-value", key);
    expect(decryptToken(encrypted, key)).toBe("refresh-token-value");
    expect(() => decryptToken({ ...encrypted, tag: "invalid" }, key)).toThrow();
  });

  it("accepts only a valid, unexpired, state-matched OAuth cookie", () => {
    const signed = signOAuthState("123e4567-e89b-12d3-a456-426614174000", "expected-state", "pkce-verifier", "test-secret", 1000);
    expect(verifyOAuthState(signed, "expected-state", "test-secret", 2000)?.verifier).toBe("pkce-verifier");
    expect(verifyOAuthState(signed, "other-state", "test-secret", 2000)).toBeNull();
    expect(verifyOAuthState(signed, "expected-state", "wrong-secret", 2000)).toBeNull();
    expect(verifyOAuthState(signed, "expected-state", "test-secret", 700000)).toBeNull();
  });

  it("exposes only bounded Gmail metadata and snippets", () => {
    const message = safeMessage({
      id: "message-1", threadId: "thread-1", snippet: "A short preview",
      labelIds: ["UNREAD"],
      payload: { headers: [{ name: "Subject", value: "Hello" }, { name: "From", value: "sender@example.com" }] }
    });
    expect(message.subject).toBe("Hello");
    expect(message.from).toBe("sender@example.com");
    expect(message.unread).toBe(true);
    expect(Object.keys(message).sort()).toEqual(["date","from","id","snippet","subject","threadId","unread"].sort());
  });
});
