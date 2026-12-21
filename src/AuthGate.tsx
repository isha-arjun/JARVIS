import { useState, type FormEvent, type ReactNode } from "react";
import { Activity, ArrowRight, LoaderCircle, LogOut, ShieldCheck, Sparkles } from "lucide-react";
import { authClient, neonAuthUrl } from "./auth-client";
import "./auth.css";
import { clearPendingVerification, getVerificationErrorMessage, readPendingVerification, savePendingVerification, shouldPromptEmailVerification } from "./authVerification";

type Props = { children: ReactNode };
type AuthMode = "signin" | "signup" | "verify";

function AuthSetupRequired() {
  return (
    <main className="auth-screen">
      <section className="auth-card">
        <div className="auth-brand"><span><Activity size={20} /></span><div><b>JARVIS</b><small>PERSONAL INTELLIGENCE</small></div></div>
        <div className="auth-kicker">CONFIGURATION REQUIRED</div>
        <h1>Authentication isn't connected yet.</h1>
        <p className="auth-copy">The Neon Auth URL is missing from this deployment. Add <code>VITE_NEON_AUTH_URL</code> to the Vercel project environment, then redeploy.</p>
      </section>
    </main>
  );
}

function AuthScreen() {
  const [mode, setMode] = useState<AuthMode>(() => typeof window !== "undefined" && readPendingVerification(window.sessionStorage) ? "verify" : "signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState(() => typeof window !== "undefined" ? readPendingVerification(window.sessionStorage)?.email ?? "" : "");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const client = authClient!;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "signup") {
        const result = await client.signUp.email({ name: name.trim(), email: email.trim(), password });
        if (result.error) throw result.error;
        savePendingVerification(window.sessionStorage, email);
        setMode("verify");
        setNotice("A verification code has been sent to your email address.");
      } else if (mode === "signin") {
        let signInError: unknown = null;
        try {
          const result = await client.signIn.email({ email: email.trim(), password });
          signInError = result.error || null;
        } catch (err) {
          signInError = err;
        }

        if (signInError) {
          if (!shouldPromptEmailVerification(signInError)) throw signInError;
          const verification = await client.emailOtp.sendVerificationOtp({
            email: email.trim(),
            type: "email-verification",
          });
          if (verification.error) throw verification.error;
          savePendingVerification(window.sessionStorage, email);
          setMode("verify");
          setNotice("Your email isn't verified yet. A verification code has been sent to your inbox.");
          return;
        }
      } else {
        const result = await client.emailOtp.verifyEmail({ email: email.trim(), otp: otp.trim() });
        if (result.error) throw result.error;
        clearPendingVerification(window.sessionStorage);
        await client.getSession();
        window.location.reload();
      }
    } catch (err) {
      setError(mode === "verify" ? getVerificationErrorMessage(err) : err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resendCode() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await client.emailOtp.sendVerificationOtp({ email: email.trim(), type: "email-verification" });
      if (result.error) throw result.error;
      setOtp("");
      setNotice("A new code was sent. Use the newest email; earlier codes may no longer work.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend the code.");
    } finally {
      setBusy(false);
    }
  }

  const title = mode === "signup" ? "Create your account." : mode === "verify" ? "Verify your email." : "Welcome back.";
  const description = mode === "signup"
    ? "Create a personal workspace for your tools and AI workflows."
    : mode === "verify"
      ? "Enter the one-time code sent to your inbox to finish setting up your account."
      : "Sign in to continue to your personal command center.";

  return (
    <main className="auth-screen">
      <section className="auth-card">
        <div className="auth-brand"><span><Activity size={20} /></span><div><b>JARVIS</b><small>PERSONAL INTELLIGENCE</small></div></div>
        <div className="auth-kicker"><span className="auth-pulse" /> SECURE WORKSPACE ACCESS</div>
        <h1>{title}</h1>
        <p className="auth-copy">{description}</p>
        <form className="auth-form" onSubmit={submit}>
          {mode === "signup" && (
            <label>Display name<input autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" required maxLength={80} /></label>
          )}
          <label>Email address<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required disabled={mode === "verify"} /></label>
          {mode === "verify" ? (
            <>
              <p className="auth-copy">Use the newest verification email. If you request another code, enter that new code instead of an earlier one.</p>
              <label>Verification code<input inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit code" required minLength={6} maxLength={6} autoFocus /></label>
            </>
          ) : (
            <label>Password<input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" required minLength={8} /></label>
          )}
          {error && <p className="auth-error" role="alert">{error}</p>}
          {notice && <p className="auth-notice" role="status">{notice}</p>}
          <button className="auth-submit" type="submit" disabled={busy}>
            {busy ? <LoaderCircle size={16} className="auth-spin" /> : <ArrowRight size={16} />}
            {busy ? "Please wait..." : mode === "signup" ? "Create account" : mode === "verify" ? "Verify email" : "Sign in"}
          </button>
        </form>
        {mode === "verify" ? (
          <div className="auth-switch"><button type="button" onClick={resendCode} disabled={busy}>Resend code</button><span>·</span><button type="button" onClick={() => { clearPendingVerification(window.sessionStorage); setMode("signin"); setOtp(""); setError(""); setNotice(""); }}>Back to sign in</button></div>
        ) : (
          <div className="auth-switch">
            {mode === "signin" ? "New to JARVIS?" : "Already have an account?"}
            <button type="button" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); setNotice(""); }}> {mode === "signin" ? "Create an account" : "Sign in"}</button>
          </div>
        )}
        <div className="auth-foot"><ShieldCheck size={14} /> Your account and connected tools stay private to you.</div>
      </section>
      <div className="auth-side-note"><Sparkles size={14} /> YOUR WORKSPACE. YOUR TOOLS. YOUR CONTROL.</div>
    </main>
  );
}

function SessionGate({ children }: Props) {
  const { data: session, isPending } = authClient!.useSession();
  const [signingOut, setSigningOut] = useState(false);

  if (isPending) {
    return <main className="auth-loading"><LoaderCircle size={22} className="auth-spin" /><span>Checking secure session...</span></main>;
  }
  if (!session?.user) return <AuthScreen />;

  async function signOut() {
    setSigningOut(true);
    try {
      await authClient!.signOut();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <>
      <div className="auth-account-pill">
        <span className="auth-account-dot" />
        <span>{session.user.name || session.user.email}</span>
        <button type="button" onClick={signOut} disabled={signingOut} aria-label="Sign out" title="Sign out"><LogOut size={14} /></button>
      </div>
      {children}
    </>
  );
}

export default function AuthGate({ children }: Props) {
  if (!neonAuthUrl || !authClient) return <AuthSetupRequired />;
  return <SessionGate>{children}</SessionGate>;
}
