"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  Crown,
  GitCompareArrows,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Shield,
  ShieldAlert,
  Snowflake,
  Sparkles,
  Swords,
  UserCircle,
  Users,
  Wrench,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SwitchAccountDialog } from "@/components/layout/switch-account-dialog";
import { RoleBadge } from "@/components/shared/role-badge";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import {
  getRecentAccountsServerSnapshot,
  getRecentAccountsSnapshot,
  saveRecentAccount,
  subscribeRecentAccounts,
} from "@/lib/client/recent-accounts";
import { logoutAction } from "@/app/(auth)/actions";
import type { AllianceSettings, AppUser } from "@/types/database";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  matchExact?: boolean;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

function buildMobileBottomTabs(role: AppUser["role"]): NavItem[] {
  if (role === "player") {
    return [
      { href: "/player", label: "Profile", icon: UserCircle, matchExact: true },
      { href: "/player/heroes", label: "Heroes", icon: Sparkles },
      { href: "/player/troops", label: "Troops", icon: Swords },
      { href: "/player/history", label: "History", icon: History },
      { href: "/settings", label: "Settings", icon: Settings },
    ];
  }

  return [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard, matchExact: true },
    { href: "/dashboard/members", label: "Members", icon: Users },
    { href: "/dashboard/history", label: "History", icon: History },
    { href: "/dashboard/statistics", label: "Stats", icon: BarChart3 },
  ];
}

function buildNavSections(role: AppUser["role"]): NavSection[] {
  if (role === "player") {
    return [
      {
        title: "Commander",
        items: [
          { href: "/player", label: "My Profile", icon: UserCircle, matchExact: true },
          { href: "/player/heroes", label: "My Heroes", icon: Sparkles },
          { href: "/player/troops", label: "My Troops", icon: Swords },
          { href: "/player/history", label: "My History", icon: History },
        ],
      },
      {
        title: "Account",
        items: [{ href: "/settings", label: "Account Settings", icon: Settings }],
      },
    ];
  }

  const sections: NavSection[] = [
    {
      title: "Alliance Command",
      items: [
        { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, matchExact: true },
        { href: "/dashboard/members", label: "All Members", icon: Users },
        { href: "/dashboard/history", label: "Player History", icon: History },
        { href: "/dashboard/statistics", label: "Alliance Statistics", icon: BarChart3 },
        { href: "/dashboard/compare", label: "Compare Players", icon: GitCompareArrows },
      ],
    },
  ];

  if (role === "admin") {
    sections.push({
      title: "Administration",
      items: [
        { href: "/admin/users", label: "User Management", icon: ShieldAlert },
        { href: "/admin/permissions", label: "Leader Permissions", icon: Crown },
        { href: "/admin/settings", label: "System Settings", icon: Wrench },
      ],
    });
  }

  sections.push({
    title: "Personal & Account",
    items: [
      { href: "/player", label: "My Player Profile", icon: UserCircle },
      { href: "/settings", label: "Account Settings", icon: Settings },
    ],
  });

  return sections;
}

function NavList({
  sections,
  pathname,
  onNavigate,
}: {
  sections: NavSection[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex-1 space-y-6 px-3 py-4" aria-label="Primary Navigation">
      {sections.map((section) => (
        <div key={section.title} className="space-y-1.5">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
            {section.title}
          </p>
          <div className="space-y-1">
            {section.items.map((item) => {
              const isActive = item.matchExact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-primary/15 text-primary border border-primary/25"
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground border border-transparent"
                  }`}
                >
                  <Icon
                    className={`size-4 shrink-0 ${
                      isActive ? "text-primary" : "text-muted-foreground"
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function AppShell({
  user,
  avatarUrl,
  allianceSettings,
  children,
}: {
  user: AppUser;
  avatarUrl?: string | null;
  allianceSettings: AllianceSettings;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);
  const [switchSessionKey, setSwitchSessionKey] = useState(0);
  const sections = buildNavSections(user.role);
  const mobileBottomTabs = buildMobileBottomTabs(user.role);
  const showMobileMoreTab = user.role !== "player";

  const recentAccounts = useSyncExternalStore(
    subscribeRecentAccounts,
    getRecentAccountsSnapshot,
    getRecentAccountsServerSnapshot
  );

  const otherAccounts = recentAccounts.filter(
    (acc) => acc.inGameId.toLowerCase() !== user.in_game_id.toLowerCase()
  );

  function openSwitchDialog() {
    setSwitchSessionKey((prev) => prev + 1);
    setSwitchOpen(true);
  }

  useEffect(() => {
    saveRecentAccount({ inGameId: user.in_game_id, name: user.full_name });
  }, [user.in_game_id, user.full_name]);

  const initials = (user.full_name || user.in_game_id)
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "W";

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-sidebar-border bg-sidebar">
        <div className="flex h-16 items-center gap-3 px-5 border-b border-sidebar-border">
          <div className="flex size-9 items-center justify-center rounded-lg border border-primary/35 bg-primary/15 text-primary">
            <Snowflake className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-foreground">
              [{allianceSettings.alliance_tag}] {allianceSettings.alliance_name}
            </p>
            <p className="truncate text-[11px] font-mono text-muted-foreground">
              {allianceSettings.server_state}
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <NavList sections={sections} pathname={pathname} />
        </div>

        <div className="border-t border-sidebar-border p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <RoleBadge role={user.role} />
            <Shield className="size-4 text-muted-foreground/60" aria-hidden="true" />
          </div>
          <p className="truncate text-xs font-mono text-muted-foreground">
            ID: {user.in_game_id}
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-30 flex h-14 sm:h-16 items-center justify-between gap-2 sm:gap-4 border-b border-border/80 bg-background/90 px-3.5 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="lg:hidden border-border shrink-0"
                  aria-label="Open navigation menu"
                >
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-[min(82vw,18rem)] bg-sidebar border-sidebar-border p-0 flex flex-col"
              >
                <SheetHeader className="h-14 sm:h-16 flex-row items-center gap-3 px-4 border-b border-sidebar-border text-left">
                  <div className="flex size-8 items-center justify-center rounded-lg border border-primary/35 bg-primary/15 text-primary shrink-0">
                    <Snowflake className="size-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <SheetTitle className="text-sm font-bold truncate">
                      [{allianceSettings.alliance_tag}] {allianceSettings.alliance_name}
                    </SheetTitle>
                    <p className="text-[11px] font-mono text-muted-foreground truncate">
                      {allianceSettings.server_state}
                    </p>
                  </div>
                </SheetHeader>
                <div className="flex-1 overflow-y-auto">
                  <NavList
                    sections={sections}
                    pathname={pathname}
                    onNavigate={() => setMobileOpen(false)}
                  />
                </div>
                <div className="border-t border-sidebar-border p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <RoleBadge role={user.role} />
                    <span className="text-xs font-mono text-muted-foreground">
                      ID: {user.in_game_id}
                    </span>
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            <div className="flex items-center gap-1.5 lg:hidden min-w-0">
              <span className="truncate text-sm font-bold text-foreground">
                [{allianceSettings.alliance_tag}]
              </span>
              <span className="truncate text-xs font-mono text-muted-foreground">
                {allianceSettings.server_state}
              </span>
            </div>

            <div className="hidden lg:flex items-center gap-2 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground/90">Whiteout Survival</span>
              <span>/</span>
              <span>Alliance Management</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden md:block">
              <RoleBadge role={user.role} />
            </div>

            <ThemeToggle className="border-border bg-card/80" />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  className="flex items-center gap-2 px-1.5 sm:px-2 hover:bg-accent"
                >
                  <Avatar className="size-8 border border-primary/30">
                    {avatarUrl ? (
                      <AvatarImage src={avatarUrl} alt={user.full_name || user.in_game_id} />
                    ) : null}
                    <AvatarFallback className="bg-primary/15 text-primary text-xs font-semibold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden sm:inline-block max-w-[160px] truncate text-sm font-medium">
                    {user.full_name || `ID: ${user.in_game_id}`}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60 bg-popover border-border">
                <DropdownMenuLabel className="font-normal py-2">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">
                      {user.full_name || "Alliance Member"}
                    </p>
                    <p className="text-xs font-mono text-muted-foreground truncate">
                      ID: {user.in_game_id}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild className="py-2.5 sm:py-1.5">
                  <Link href="/settings" className="cursor-pointer">
                    <Settings className="mr-2 size-4" />
                    Account Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={openSwitchDialog}
                  className="cursor-pointer py-2.5 sm:py-1.5"
                >
                  <ArrowLeftRight className="mr-2 size-4 text-primary" />
                  Switch Account
                </DropdownMenuItem>
                <Separator className="my-1" />
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="flex w-full items-center rounded-sm px-2 py-2.5 sm:py-1.5 text-sm text-destructive hover:bg-destructive/10 cursor-pointer"
                  >
                    <LogOut className="mr-2 size-4" />
                    Sign Out
                  </button>
                </form>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-3.5 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-border/85 bg-card/95 backdrop-blur-md pb-[max(0.25rem,env(safe-area-inset-bottom))]"
      >
        <div
          className={`grid ${showMobileMoreTab ? "grid-cols-5" : "grid-cols-5"} max-w-lg mx-auto`}
        >
          {mobileBottomTabs.map((item) => {
            const isActive = item.matchExact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[54px] px-1 py-1.5 text-[11px] font-medium transition-colors ${
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <div
                  className={`flex items-center justify-center rounded-full px-3 py-0.5 transition-colors ${
                    isActive ? "bg-primary/15" : ""
                  }`}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </div>
                <span className="truncate max-w-full">{item.label}</span>
              </Link>
            );
          })}

          {showMobileMoreTab ? (
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 min-h-[54px] px-1 py-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <div className="flex items-center justify-center rounded-full px-3 py-0.5">
                <Menu className="size-4" aria-hidden="true" />
              </div>
              <span>More</span>
            </button>
          ) : null}
        </div>
      </nav>

      <SwitchAccountDialog
        key={switchSessionKey}
        open={switchOpen}
        onOpenChange={setSwitchOpen}
        currentInGameId={user.in_game_id}
        otherAccounts={otherAccounts}
      />
    </div>
  );
}
