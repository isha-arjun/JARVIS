-- Server-only connection storage. Browser roles receive no table privileges.
CREATE TABLE IF NOT EXISTS public.user_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('google_gmail')),
  provider_account_id text NOT NULL,
  email text NOT NULL,
  refresh_token_ciphertext text NOT NULL,
  refresh_token_iv text NOT NULL,
  refresh_token_tag text NOT NULL,
  scopes text[] NOT NULL DEFAULT ARRAY[]::text[],
  connected_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, provider)
);
CREATE INDEX IF NOT EXISTS user_connections_user_id_idx ON public.user_connections(user_id);
ALTER TABLE public.user_connections ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.user_connections FROM PUBLIC;
