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

  return code === "email_not_verified"
    || message.includes("email not verified")
    || message.includes("email is not verified")
    || message.includes("email verification required");
}
