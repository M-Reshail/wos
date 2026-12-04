"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeftRight, Loader2, User } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { InGameIdField } from "@/components/auth/ingame-id-field";
import {
  saveRecentAccount,
  storeBrowserCredential,
  type RecentAccount,
} from "@/lib/client/recent-accounts";
import { loginAction } from "@/app/(auth)/actions";

export function SwitchAccountDialog({
  open,
  onOpenChange,
  currentInGameId,
  initialTargetId,
  otherAccounts,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentInGameId: string;
  initialTargetId?: string;
  otherAccounts: RecentAccount[];
}) {
  const router = useRouter();
  const passwordRef = useRef<HTMLInputElement | null>(null);
  const [inGameId, setInGameId] = useState(initialTargetId ?? "");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    if (inGameId.trim().toLowerCase() === currentInGameId.trim().toLowerCase()) {
      setErrorMessage("You are already signed in to this account.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await loginAction({ inGameId, password });
      if (!result.ok) {
        setErrorMessage(result.message ?? "Unable to switch account.");
        return;
      }

      saveRecentAccount({ inGameId });
      await storeBrowserCredential({ inGameId, password });
      toast.success(`Switched to account #${inGameId.trim()}.`);
      onOpenChange(false);
      router.push(result.redirectTo ?? "/");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowLeftRight className="size-4 text-primary" aria-hidden="true" />
            Switch Account
          </DialogTitle>
          <DialogDescription>
            Currently signed in as{" "}
            <span className="font-mono font-semibold text-foreground">
              #{currentInGameId}
            </span>
            . Pick a saved account or enter another In-game User ID and password.
          </DialogDescription>
        </DialogHeader>

        {otherAccounts.length > 0 ? (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">
              Quick Select Saved Accounts
            </p>
            <div className="flex flex-wrap gap-2">
              {otherAccounts.map((acc) => {
                const selected =
                  inGameId.trim().toLowerCase() === acc.inGameId.toLowerCase();
                return (
                  <button
                    key={acc.inGameId}
                    type="button"
                    onClick={() => {
                      setInGameId(acc.inGameId);
                      setErrorMessage(null);
                      passwordRef.current?.focus();
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                      selected
                        ? "border-primary bg-primary/15 text-primary font-semibold"
                        : "border-border bg-muted/50 text-foreground hover:bg-accent"
                    }`}
                  >
                    <User className="size-3" aria-hidden="true" />
                    <span className="font-mono">{acc.inGameId}</span>
                    {acc.name ? (
                      <span className="text-muted-foreground">({acc.name})</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {errorMessage ? (
          <Alert variant="destructive" className="border-destructive/40 bg-destructive/10">
            <AlertCircle className="size-4" />
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}

        <form method="post" onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="switch-ingame-id">In-game User ID</Label>
            <InGameIdField
              id="switch-ingame-id"
              value={inGameId}
              onChange={setInGameId}
              onSelectSaved={() => passwordRef.current?.focus()}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="switch-password">Password</Label>
            <Input
              ref={passwordRef}
              id="switch-password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter account password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting} className="font-semibold gap-1.5">
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Switching...
                </>
              ) : (
                <>
                  <ArrowLeftRight className="size-4" />
                  Switch Account
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
