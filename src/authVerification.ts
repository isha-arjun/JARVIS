type AuthErrorLike = {
  status?: number;
  code?: string;
  message?: string;
};

export function shouldPromptEmailVerification(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;

  const authError = error as AuthErrorLike;
  const message = typeof authError.message === "string" ? authError.message.toLowerCase() : "";
  const code = typeof authError.code === "string" ? authError.code.toLowerCase() : "";

  // Neon Auth / Better Auth reports an unverified email during password sign-in
  // with HTTP 403. This helper is only used for the sign-in request.
  return authError.status === 403
    || code === "email_not_verified"
    || message.includes("email not verified")
    || message.includes("email is not verified")
    || message.includes("email verification required");
}


export function getVerificationErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (/invalid\s+(verification\s+)?otp|invalid\s+code/i.test(message)) {
    return "That code wasn't accepted. If you requested another code, use the newest email. You can also resend a fresh code below.";
  }
  return message || "Something went wrong. Please try again.";
}


const PENDING_VERIFICATION_KEY = "jarvis.pendingVerification";

type VerificationStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function readPendingVerification(storage: VerificationStorage): { email: string } | null {
  try {
    const raw = storage.getItem(PENDING_VERIFICATION_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !("email" in parsed)
      || typeof parsed.email !== "string" || !parsed.email.trim()) return null;
    return { email: parsed.email };
  } catch {
    return null;
  }
}

export function savePendingVerification(storage: VerificationStorage, email: string): void {
  storage.setItem(PENDING_VERIFICATION_KEY, JSON.stringify({ email: email.trim() }));
}

export function clearPendingVerification(storage: VerificationStorage): void {
  storage.removeItem(PENDING_VERIFICATION_KEY);
}
