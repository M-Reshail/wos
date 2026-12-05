"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeftRight, Loader2 } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  saveRecentAccount,
  storeBrowserCredential,
  type RecentAccount,
} from "@/lib/client/recent-accounts";
import { loginAction } from "@/app/(auth)/actions";

const MANUAL_OPTION = "__manual__";

export function SwitchAccountDialog({
  open,
  onOpenChange,
  currentInGameId,
  otherAccounts,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentInGameId: string;
  otherAccounts: RecentAccount[];
}) {
  const router = useRouter();
  const passwordRef = useRef<HTMLInputElement | null>(null);

  const initialSelection = otherAccounts[0]?.inGameId ?? MANUAL_OPTION;
  const [selectedOption, setSelectedOption] = useState(initialSelection);
  const [manualId, setManualId] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const targetInGameId =
    selectedOption === MANUAL_OPTION ? manualId.trim() : selectedOption;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    if (!targetInGameId) {
      setErrorMessage("Select or enter an In-game User ID.");
      return;
    }

    if (targetInGameId.toLowerCase() === currentInGameId.trim().toLowerCase()) {
      setErrorMessage("You are already signed in to this account.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await loginAction({
        inGameId: targetInGameId,
        password,
      });
      if (!result.ok) {
        setErrorMessage(result.message ?? "Unable to switch account.");
        return;
      }

      const matched = otherAccounts.find(
        (acc) => acc.inGameId.toLowerCase() === targetInGameId.toLowerCase()
      );
      saveRecentAccount({ inGameId: targetInGameId, name: matched?.name });
      await storeBrowserCredential({
        inGameId: targetInGameId,
        password,
        name: matched?.name,
      });
      toast.success(`Switched to account #${targetInGameId}.`);
      onOpenChange(false);
      const targetPath = result.redirectTo ?? "/";
      if (
        typeof window !== "undefined" &&
        window.location.pathname === targetPath
      ) {
        router.refresh();
      } else {
        router.push(targetPath);
      }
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
            . Select another account and confirm its password to switch securely.
          </DialogDescription>
        </DialogHeader>

        {errorMessage ? (
          <Alert variant="destructive" className="border-destructive/40 bg-destructive/10">
            <AlertCircle className="size-4" />
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}

        <form method="post" onSubmit={handleSubmit} className="space-y-4">
          {otherAccounts.length > 0 ? (
            <div className="space-y-2">
              <Label htmlFor="switch-account-select">In-game User ID</Label>
              <Select
                value={selectedOption}
                onValueChange={(val) => {
                  setSelectedOption(val);
                  setErrorMessage(null);
                  if (val !== MANUAL_OPTION) {
                    passwordRef.current?.focus();
                  }
                }}
              >
                <SelectTrigger id="switch-account-select" className="w-full font-mono">
                  <SelectValue placeholder="Choose an account..." />
                </SelectTrigger>
                <SelectContent>
                  {otherAccounts.map((acc) => (
                    <SelectItem
                      key={acc.inGameId}
                      value={acc.inGameId}
                      className="font-mono"
                    >
                      {acc.inGameId}
                      {acc.name ? ` — ${acc.name}` : ""}
                    </SelectItem>
                  ))}
                  <SelectItem value={MANUAL_OPTION}>
                    Use another In-game User ID...
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          ) : null}

          {selectedOption === MANUAL_OPTION ? (
            <div className="space-y-2">
              <Label htmlFor="switch-manual-id">In-game User ID</Label>
              <Input
                id="switch-manual-id"
                name="wos_ingame_id"
                type="text"
                autoComplete="off"
                placeholder="e.g. 431183395"
                className="font-mono"
                value={manualId}
                onChange={(e) => setManualId(e.target.value)}
                required
              />
            </div>
          ) : null}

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
