export function shouldPromptEmailVerification(error: { status?: number } | null | undefined): boolean {
  return error?.status === 403;
}
