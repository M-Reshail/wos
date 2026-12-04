"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, LogIn, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InGameIdField } from "@/components/auth/ingame-id-field";
import {
  saveRecentAccount,
  storeBrowserCredential,
} from "@/lib/client/recent-accounts";
import { loginAction, registerAction } from "@/app/(auth)/actions";

export function LandingAuthCard({
  supabaseConfigured,
}: {
  supabaseConfigured: boolean;
}) {
  const router = useRouter();
  const loginPasswordRef = useRef<HTMLInputElement | null>(null);

  // Sign In state
  const [loginId, setLoginId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Register state
  const [fullName, setFullName] = useState("");
  const [regId, setRegId] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [regError, setRegError] = useState<string | null>(null);
  const [registering, setRegistering] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const result = await loginAction({
        inGameId: loginId,
        password: loginPassword,
      });
      if (!result.ok) {
        setLoginError(result.message ?? "Unable to sign in.");
        return;
      }
      saveRecentAccount({ inGameId: loginId });
      await storeBrowserCredential({
        inGameId: loginId,
        password: loginPassword,
      });
      toast.success("Signed in to Alliance Command.");
      router.push(result.redirectTo ?? "/");
      router.refresh();
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setRegError(null);
    setRegistering(true);
    try {
      const result = await registerAction({
        fullName,
        inGameId: regId,
        password: regPassword,
        confirmPassword: regConfirm,
      });
      if (!result.ok) {
        setRegError(result.message ?? "Registration failed.");
        return;
      }
      saveRecentAccount({ inGameId: regId, name: fullName });
      await storeBrowserCredential({
        inGameId: regId,
        password: regPassword,
        name: fullName,
      });
      toast.success("Welcome to State 2977! Complete your commander profile.");
      router.push(result.redirectTo ?? "/player/onboarding");
      router.refresh();
    } finally {
      setRegistering(false);
    }
  }

  return (
    <Card className="w-full max-w-md border-sky-200/90 dark:border-sky-400/25 frost-panel gold-glow-subtle shadow-2xl">
      <CardHeader className="space-y-1.5 pb-4 text-center">
        <CardTitle className="text-xl font-bold tracking-tight text-foreground">
          Alliance Command Portal
        </CardTitle>
        <CardDescription className="text-muted-foreground">
          Sign in or register using your Whiteout Survival In-game User ID.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {!supabaseConfigured ? (
          <Alert className="mb-4 border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
            <AlertCircle className="size-4 text-amber-600 dark:text-amber-300" />
            <AlertTitle>Supabase Not Connected</AlertTitle>
            <AlertDescription className="text-xs text-amber-800 dark:text-amber-200/90">
              Configure <code className="font-mono">.env.local</code> with your Supabase
              project URL and key, then restart the server.
            </AlertDescription>
          </Alert>
        ) : null}

        <Tabs defaultValue="signin" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-sky-100/80 dark:bg-secondary/80 border border-sky-200 dark:border-border/80 mb-5">
            <TabsTrigger value="signin" className="gap-1.5">
              <LogIn className="size-3.5" aria-hidden="true" />
              Sign In
            </TabsTrigger>
            <TabsTrigger value="register" className="gap-1.5">
              <UserPlus className="size-3.5" aria-hidden="true" />
              Register
            </TabsTrigger>
          </TabsList>

          <TabsContent value="signin" className="mt-0">
            {loginError ? (
              <Alert
                variant="destructive"
                className="mb-4 border-red-200 bg-red-50 text-red-900 dark:border-destructive/45 dark:bg-destructive/15 dark:text-red-200"
              >
                <AlertCircle className="size-4" />
                <AlertDescription>{loginError}</AlertDescription>
              </Alert>
            ) : null}

            <form method="post" onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="landing-login-id">In-game User ID</Label>
                <InGameIdField
                  id="landing-login-id"
                  value={loginId}
                  onChange={setLoginId}
                  onSelectSaved={() => loginPasswordRef.current?.focus()}
                  className="bg-white dark:bg-background/70"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="landing-login-pass">Password</Label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-sky-700 dark:text-sky-300 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <Input
                  ref={loginPasswordRef}
                  id="landing-login-pass"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="bg-white dark:bg-background/70"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                />
              </div>

              <Button
                type="submit"
                className="w-full font-semibold"
                disabled={loggingIn}
              >
                {loggingIn ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Signing In...
                  </>
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="register" className="mt-0">
            {regError ? (
              <Alert
                variant="destructive"
                className="mb-4 border-red-200 bg-red-50 text-red-900 dark:border-destructive/45 dark:bg-destructive/15 dark:text-red-200"
              >
                <AlertCircle className="size-4" />
                <AlertDescription>{regError}</AlertDescription>
              </Alert>
            ) : null}

            <form method="post" onSubmit={handleRegister} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="landing-reg-name">Commander Name</Label>
                <Input
                  id="landing-reg-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. FrostValkyrie"
                  className="bg-white dark:bg-background/70"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="landing-reg-id">In-game User ID</Label>
                <InGameIdField
                  id="landing-reg-id"
                  value={regId}
                  onChange={setRegId}
                  isRegistration
                  className="bg-white dark:bg-background/70"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="landing-reg-pass">Password</Label>
                <Input
                  id="landing-reg-pass"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  className="bg-white dark:bg-background/70"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="landing-reg-confirm">Confirm Password</Label>
                <Input
                  id="landing-reg-confirm"
                  name="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Re-enter password"
                  className="bg-white dark:bg-background/70"
                  value={regConfirm}
                  onChange={(e) => setRegConfirm(e.target.value)}
                  required
                />
              </div>

              <Button
                type="submit"
                className="w-full font-semibold"
                disabled={registering}
              >
                {registering ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  "Create Account"
                )}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
