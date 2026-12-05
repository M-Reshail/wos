"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { ChevronDown, User, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  getRecentAccountsServerSnapshot,
  getRecentAccountsSnapshot,
  removeRecentAccount,
  subscribeRecentAccounts,
} from "@/lib/client/recent-accounts";

export function InGameIdField({
  id,
  value,
  onChange,
  onSelectSaved,
  placeholder = "e.g. 422348039",
  className = "",
  required = true,
  isRegistration = false,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onSelectSaved?: () => void;
  placeholder?: string;
  className?: string;
  required?: boolean;
  isRegistration?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);

  const recentAccounts = useSyncExternalStore(
    subscribeRecentAccounts,
    getRecentAccountsSnapshot,
    getRecentAccountsServerSnapshot
  );

  const matchingAccounts = recentAccounts.filter((acc) => {
    const q = value.trim().toLowerCase();
    if (!q) return true;
    return (
      acc.inGameId.toLowerCase().includes(q) ||
      (acc.name ?? "").toLowerCase().includes(q)
    );
  });

  const showDropdown = !isRegistration && open && matchingAccounts.length > 0;

  return (
    <div
      ref={containerRef}
      className="relative"
      onBlur={(e) => {
        if (!containerRef.current?.contains(e.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <div className="relative">
        <Input
          id={id}
          name="wos_ingame_id"
          type="text"
          autoComplete={isRegistration ? "username" : "off"}
          placeholder={placeholder}
          className={`font-mono ${!isRegistration && recentAccounts.length > 0 ? "pr-9" : ""} ${className}`}
          value={value}
          onFocus={() => {
            if (!isRegistration && recentAccounts.length > 0) {
              setOpen(true);
            }
          }}
          onClick={() => {
            if (!isRegistration && recentAccounts.length > 0) {
              setOpen(true);
            }
          }}
          onChange={(e) => {
            onChange(e.target.value);
            if (!isRegistration && recentAccounts.length > 0) {
              setOpen(true);
            }
          }}
          required={required}
        />

        {!isRegistration && recentAccounts.length > 0 ? (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Show saved In-game User IDs"
            onClick={() => setOpen((prev) => !prev)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors"
          >
            <ChevronDown
              className={`size-4 transition-transform ${open ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>
        ) : null}
      </div>

      {showDropdown ? (
        <div
          role="listbox"
          aria-label="Saved In-game User IDs"
          className="absolute left-0 right-0 top-full z-50 mt-1.5 rounded-lg border border-border bg-popover text-popover-foreground shadow-lg overflow-hidden"
        >
          <div className="px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground border-b border-border/60 bg-muted/40">
            Saved In-game IDs on this browser
          </div>
          <ul className="max-h-48 overflow-y-auto py-1">
            {matchingAccounts.map((acc) => (
              <li
                key={acc.inGameId}
                className="flex items-center justify-between gap-2 px-2 py-1 hover:bg-accent/70 transition-colors"
              >
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange(acc.inGameId);
                    setOpen(false);
                    onSelectSaved?.();
                  }}
                  className="flex flex-1 min-h-10 items-center gap-2 rounded px-1.5 py-1.5 text-left text-sm cursor-pointer"
                >
                  <User className="size-3.5 text-primary shrink-0" aria-hidden="true" />
                  <span className="font-mono font-semibold text-foreground">
                    {acc.inGameId}
                  </span>
                  {acc.name ? (
                    <span className="text-xs text-muted-foreground truncate">
                      ({acc.name})
                    </span>
                  ) : null}
                </button>
                <button
                  type="button"
                  aria-label={`Forget ${acc.inGameId}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => removeRecentAccount(acc.inGameId)}
                  className="flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
