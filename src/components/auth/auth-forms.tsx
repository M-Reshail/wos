"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, KeyRound, Loader2, Snowflake } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { InGameIdField } from "@/components/auth/ingame-id-field";
import { Snowfall3D } from "@/components/shared/snowfall-3d";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import {
  saveRecentAccount,
  storeBrowserCredential,
} from "@/lib/client/recent-accounts";
import {
  loginAction,
  registerAction,
  resetPasswordAction,
} from "@/app/(auth)/actions";

function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-3.5 py-8 sm:px-4 sm:py-12 overflow-hidden bg-sky-50 dark:bg-[#08101a]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-cover bg-center bg-no-repeat scale-105 brightness-110 saturate-110 dark:brightness-90 dark:saturate-100"
        style={{ backgroundImage: "url('/images/wos-landing-bg.jpg')" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-b from-sky-100/50 via-white/30 to-sky-100/65 dark:from-[#050c14]/75 dark:via-[#08121d]/65 dark:to-[#050c14]/90"
      />

      <Snowfall3D />

      <div className="fixed top-3.5 right-3.5 sm:top-5 sm:right-5 z-20">
        <ThemeToggle className="bg-white/90 dark:bg-[#0c1726]/85 border-sky-200 dark:border-sky-400/25 backdrop-blur-md shadow-sm" />
      </div>

      <div className="relative z-10 w-full flex flex-col items-center">
        <Link
          href="/"
          className="mb-6 flex items-center gap-3 rounded-xl bg-white/85 dark:bg-[#0c1726]/85 px-4 py-2 border border-sky-200 dark:border-sky-400/25 shadow-sm backdrop-blur-md hover:bg-white dark:hover:bg-[#0e1b2c] transition-colors"
        >
          <div className="flex size-9 items-center justify-center rounded-lg bg-sky-600 dark:bg-sky-500/20 dark:border dark:border-sky-400/35 text-white dark:text-sky-300 shadow-sm">
            <Snowflake className="size-5" aria-hidden="true" />
          </div>
          <div>
            <span className="block text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Whiteout Survival
            </span>
            <span className="block text-[11px] font-mono font-semibold text-sky-700 dark:text-amber-300">
              STATE 2977 • ALLIANCE COMMAND
            </span>
          </div>
        </Link>

        <Card className="w-full max-w-md border-sky-200/90 dark:border-sky-400/25 frost-panel gold-glow-subtle shadow-2xl">
          <CardHeader className="space-y-1.5">
            <CardTitle className="text-xl font-bold text-foreground">{title}</CardTitle>
            <CardDescription className="text-muted-foreground">{description}</CardDescription>
          </CardHeader>
          <CardContent>{children}</CardContent>
          {footer ? (
            <CardFooter className="border-t border-border/70 pt-4 text-sm text-muted-foreground justify-center">
              {footer}
            </CardFooter>
          ) : null}
        </Card>
      </div>
    </div>
  );
}

export function LoginForm({
  nextPath,
  errorCode,
  supabaseConfigured,
}: {
  nextPath?: string;
  errorCode?: string;
  supabaseConfigured: boolean;
}) {
  const router = useRouter();
  const passwordRef = useRef<HTMLInputElement | null>(null);
  const [inGameId, setInGameId] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(() => {
    if (errorCode === "inactive") {
      return "Your account has been suspended. Contact an Alliance Admin.";
    }
    if (errorCode === "auth_callback" || errorCode === "invalid_link") {
      return "Session link expired or invalid. Sign in using your In-game User ID and password.";
    }
    if (errorCode === "setup") {
      return "Supabase environment variables are not configured yet.";
    }
    return null;
  });
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const result = await loginAction({ inGameId, password, next: nextPath });
      if (!result.ok) {
        setErrorMessage(result.message ?? "Unable to sign in.");
        return;
      }
      saveRecentAccount({ inGameId });
      await storeBrowserCredential({ inGameId, password });
      toast.success("Signed in to Alliance Command.");
      router.push(result.redirectTo ?? "/");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Sign in to Alliance Command"
      description="Enter your Whiteout Survival In-game User ID and password."
      footer={
        <span>
          New to the alliance?{" "}
          <Link href="/register" className="text-primary font-medium hover:underline">
            Register with In-game ID
          </Link>
        </span>
      }
    >
      {!supabaseConfigured ? (
        <Alert className="mb-4 border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertCircle className="size-4 text-amber-600 dark:text-amber-300" />
          <AlertTitle>Supabase Not Connected</AlertTitle>
          <AlertDescription className="text-xs text-amber-800 dark:text-amber-200/90">
            Copy <code className="font-mono">.env.example</code> to{" "}
            <code className="font-mono">.env.local</code> and add your Supabase URL and
            Anon Key.
          </AlertDescription>
        </Alert>
      ) : null}

      {errorMessage ? (
        <Alert variant="destructive" className="mb-4 border-destructive/40 bg-destructive/10">
          <AlertCircle className="size-4" />
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <form method="post" onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="login-ingame-id">In-game User ID</Label>
          <InGameIdField
            id="login-ingame-id"
            value={inGameId}
            onChange={setInGameId}
            onSelectSaved={() => passwordRef.current?.focus()}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password">Password</Label>
            <Link
              href="/forgot-password"
              className="text-xs text-primary hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            ref={passwordRef}
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <Button type="submit" className="w-full h-11 sm:h-10 font-semibold" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />
              Authenticating...
            </>
          ) : (
            "Sign In"
          )}
        </Button>
      </form>
    </AuthShell>
  );
}

export function RegisterForm({ supabaseConfigured }: { supabaseConfigured: boolean }) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [inGameId, setInGameId] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const result = await registerAction({
        fullName,
        inGameId,
        password,
        confirmPassword,
      });

      if (!result.ok) {
        setErrorMessage(result.message ?? "Registration failed.");
        return;
      }

      saveRecentAccount({ inGameId, name: fullName });
      await storeBrowserCredential({
        inGameId,
        password,
        name: fullName,
      });
      toast.success("Account registered! Complete your commander profile.");
      router.push(result.redirectTo ?? "/player/onboarding");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Register with In-game User ID"
      description="Create your player account using your unique Whiteout Survival ID. New accounts always start with Player permissions."
      footer={
        <span>
          Already registered?{" "}
          <Link href="/login" className="text-primary font-medium hover:underline">
            Sign in
          </Link>
        </span>
      }
    >
      {!supabaseConfigured ? (
        <Alert className="mb-4 border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertCircle className="size-4 text-amber-600 dark:text-amber-300" />
          <AlertDescription className="text-xs text-amber-800 dark:text-amber-200/90">
            Configure <code className="font-mono">.env.local</code> with your Supabase
            credentials before registering users.
          </AlertDescription>
        </Alert>
      ) : null}

      {errorMessage ? (
        <Alert variant="destructive" className="mb-4 border-destructive/40 bg-destructive/10">
          <AlertCircle className="size-4" />
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <form method="post" onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="reg-name">Commander Display Name</Label>
          <Input
            id="reg-name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="e.g. FrostValkyrie"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="reg-ingame-id">In-game User ID</Label>
          <InGameIdField
            id="reg-ingame-id"
            value={inGameId}
            onChange={setInGameId}
            isRegistration
            placeholder="e.g. 433454545"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="reg-password">Password</Label>
          <Input
            id="reg-password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="reg-confirm">Confirm Password</Label>
          <Input
            id="reg-confirm"
            name="confirm-password"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>

        <Button type="submit" className="w-full h-11 sm:h-10 font-semibold" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />
              Creating Account...
            </>
          ) : (
            "Create Account"
          )}
        </Button>
      </form>
    </AuthShell>
  );
}

export function ForgotPasswordForm() {
  return (
    <AuthShell
      title="Password Recovery"
      description="Accounts authenticate exclusively with your In-game User ID and password—no email address is stored or required."
      footer={
        <Link href="/login" className="text-primary font-medium hover:underline">
          Back to Sign In
        </Link>
      }
    >
      <div className="space-y-4">
        <Alert className="border-primary/35 bg-primary/10">
          <KeyRound className="size-4 text-primary" />
          <AlertTitle>Admin-Assisted Password Reset</AlertTitle>
          <AlertDescription className="text-xs leading-relaxed mt-1">
            If you forgot your password, message your <strong>Alliance Admin (R5)</strong>{" "}
            in-game or on Discord with your <strong>In-game User ID</strong>. The Admin can
            issue a temporary password from{" "}
            <span className="font-mono text-primary">User Management</span>, after which
            you can set a new personal password in{" "}
            <span className="font-mono text-primary">Account Settings</span>.
          </AlertDescription>
        </Alert>

        <Button asChild variant="outline" className="w-full">
          <Link href="/login">Return to Sign In</Link>
        </Button>
      </div>
    </AuthShell>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const result = await resetPasswordAction({ password, confirmPassword });
      if (!result.ok) {
        setErrorMessage(result.message ?? "Unable to update password.");
        return;
      }
      toast.success("Password updated successfully.");
      router.push("/login");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Set New Password"
      description="Choose a strong password for your Alliance Command account."
    >
      {errorMessage ? (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="size-4" />
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="new-password">New Password</Label>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm-new-password">Confirm Password</Label>
          <Input
            id="confirm-new-password"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>
        <Button type="submit" className="w-full font-semibold" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="mr-2 size-4 animate-spin" />
              Saving Password...
            </>
          ) : (
            "Save New Password"
          )}
        </Button>
      </form>
    </AuthShell>
  );
}
