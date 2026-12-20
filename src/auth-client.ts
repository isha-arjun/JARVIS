import { createAuthClient } from "@neon/auth";
import { BetterAuthReactAdapter } from "@neon/auth/react/adapters";

export const neonAuthUrl = import.meta.env.VITE_NEON_AUTH_URL;
export const authClient = neonAuthUrl
  ? createAuthClient(neonAuthUrl, {
      adapter: BetterAuthReactAdapter({ fetchOptions: { credentials: "include" } })
    })
  : null;
