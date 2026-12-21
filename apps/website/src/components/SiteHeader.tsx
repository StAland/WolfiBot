
"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  House,
  Gamepad2,
  Trophy,
  CalendarDays,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  LogIn,
  LogOut,
  UserRound,
  ShieldCheck,
} from "lucide-react";
import ThemeToggle from "./ThemeToggle";

interface SiteHeaderProps {
  currentUser: {
    displayName: string;
    isAdmin: boolean;
    canAccessAdmin: boolean;
  } | null;
}

const navigationItems = [
  {
    label: "Startseite",
    href: "/",
    icon: House,
  },
  {
    label: "Rangliste",
    href: "/rangliste",
    icon: Trophy,
  },
  {
    label: "Streamplan",
    href: "/streamplan",
    icon: CalendarDays,
  },
  {
    label: "Spiele",
    href: "/spiele",
    icon: Gamepad2,
  },
];

const STORAGE_KEY = "eiswolfth-sidebar-collapsed";

export default function SiteHeader({
  currentUser,
}: SiteHeaderProps) {
  const pathname = usePathname();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  useEffect(() => {
    const savedState = localStorage.getItem(STORAGE_KEY);
    setCollapsed(savedState === "true");
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;

    localStorage.setItem(STORAGE_KEY, String(collapsed));

    document.documentElement.style.setProperty(
      "--sidebar-width",
      collapsed ? "72px" : "260px"
    );
  }, [collapsed, loaded]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
  }, [pathname]);

  function isActive(href: string) {
    if (href === "/") {
      return pathname === "/";
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  }

  async function handleLogout() {
    const response = await fetch("/api/auth/logout", {
      method: "POST",
    });

    if (response.ok || response.redirected) {
      window.location.assign("/");
    }
  }

  return (
    <>
      {/* Desktop-Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-border bg-surface/95 text-foreground backdrop-blur-xl transition-[width] duration-300 md:flex ${
          collapsed ? "w-[72px]" : "w-[260px]"
        }`}
      >
        {/* Logo */}
        <div
          className={`flex h-20 shrink-0 items-center border-b border-border ${
            collapsed ? "justify-center px-2" : "px-5"
          }`}
        >
          <Link
            href="/"
            aria-label="Eiswolfth Achievements – Startseite"
            title="Eiswolfth Achievements"
            className="flex min-w-0 items-center gap-3"
          >
            <div className="shrink-0 rounded-xl border border-border bg-primary/10 p-1.5">
              <Image
                src="/eiswolfth-logo.png"
                alt=""
                width={36}
                height={36}
                className="object-contain"
              />
            </div>

            {!collapsed && (
              <span className="min-w-0 text-base font-bold tracking-tight">
                Eiswolfths
                <span className="block text-primary">
                  Achievements
                </span>
              </span>
            )}
          </Link>
        </div>

        {/* Hauptnavigation */}
        <nav
          aria-label="Hauptnavigation"
          className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3"
        >
          {navigationItems.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                className={`flex min-h-12 items-center rounded-xl text-sm font-semibold transition ${
                  collapsed
                    ? "justify-center px-2"
                    : "gap-3 px-4"
                } ${
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted hover:bg-surface-elevated hover:text-foreground"
                }`}
              >
                <Icon size={21} className="shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}

          {/* Adminbereich – immer letzter Navigationseintrag */}
          {currentUser?.canAccessAdmin && (
            <Link
              href="/admin"
              aria-current={isActive("/admin") ? "page" : undefined}
              title={collapsed ? "Adminbereich" : undefined}
              className={`flex min-h-12 items-center rounded-xl text-sm font-semibold transition ${
                collapsed
                  ? "justify-center px-2"
                  : "gap-3 px-4"
              } ${
                isActive("/admin")
                  ? "bg-primary/10 text-primary"
                  : "text-muted hover:bg-surface-elevated hover:text-foreground"
              }`}
            >
              <ShieldCheck size={21} className="shrink-0" />
              {!collapsed && <span>Adminbereich</span>}
            </Link>
          )}
        </nav>

        {/* Sidebar-Steuerung */}
        <div className="shrink-0 border-t border-border px-3 pb-16 pt-3">
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={
              collapsed
                ? "Navigation ausklappen"
                : "Navigation einklappen"
            }
            aria-expanded={!collapsed}
            title={
              collapsed
                ? "Navigation ausklappen"
                : "Navigation einklappen"
            }
            className={`flex min-h-12 w-full items-center rounded-xl text-muted transition hover:bg-surface-elevated hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              collapsed ? "justify-center" : "gap-3 px-4"
            }`}
          >
            {collapsed ? (
              <PanelLeftOpen size={21} />
            ) : (
              <>
                <PanelLeftClose size={21} />
                <span className="text-sm font-semibold">
                  Menü einklappen
                </span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Desktop-Topbar */}
      <header
        className="sticky top-0 z-30 hidden h-16 items-center justify-end gap-3 border-b border-border bg-background/90 px-6 backdrop-blur-xl md:flex"
        style={{
          marginLeft: "var(--sidebar-width, 260px)",
        }}
      >
        <a
          href="https://www.twitch.tv/eiswolfth"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary/20"
        >
          <ExternalLink size={17} />
          Zu Eiswolfth
        </a>

        {currentUser ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setAccountMenuOpen((open) => !open)}
              aria-expanded={accountMenuOpen}
              className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm font-semibold transition hover:bg-surface-elevated"
            >
              <UserRound size={18} />
              <span>{currentUser.displayName}</span>
              {currentUser.isAdmin && (
                <ShieldCheck size={17} className="text-primary" />
              )}
            </button>

            {accountMenuOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-52 rounded-xl border border-border bg-surface p-2 shadow-xl">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-400 hover:bg-surface-elevated"
                >
                  <LogOut size={17} />
                  Abmelden
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link
            href="/api/auth/twitch"
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            <LogIn size={17} />
            Mit Twitch anmelden
          </Link>
        )}

        <ThemeToggle />
      </header>

      {/* Mobile Navigation */}
      <header className="sticky top-0 z-50 border-b border-border bg-surface/95 text-foreground backdrop-blur-xl md:hidden">
        <div className="flex h-16 items-center justify-between gap-3 px-4">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-3"
            aria-label="Eiswolfth Achievements – Startseite"
          >
            <Image
              src="/eiswolfth-logo.png"
              alt=""
              width={36}
              height={36}
              className="shrink-0 object-contain"
            />

            <span className="truncate text-base font-bold">
              Eiswolfths
              <span className="text-primary">Achievements</span>
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />

            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label={
                mobileMenuOpen ? "Menü schließen" : "Menü öffnen"
              }
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface text-foreground transition hover:bg-surface-elevated"
            >
              {mobileMenuOpen ? (
                <X size={21} />
              ) : (
                <Menu size={21} />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-navigation"
            aria-label="Mobile Navigation"
            className="border-t border-border bg-surface px-4 py-3"
          >
            <div className="flex flex-col gap-2">
              {navigationItems.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                      active
                        ? "bg-primary/10 text-primary"
                        : "text-muted hover:bg-surface-elevated hover:text-foreground"
                    }`}
                  >
                    <Icon size={20} />
                    {item.label}
                  </Link>
                );
              })}

              {/* Adminbereich – immer letzter Navigationseintrag */}
              {currentUser?.canAccessAdmin && (
                <Link
                  href="/admin"
                  aria-current={isActive("/admin") ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    isActive("/admin")
                      ? "bg-primary/10 text-primary"
                      : "text-muted hover:bg-surface-elevated hover:text-foreground"
                  }`}
                >
                  <ShieldCheck size={20} />
                  Adminbereich
                </Link>
              )}

              <a
                href="https://www.twitch.tv/eiswolfth"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-primary transition hover:bg-primary/10"
              >
                <ExternalLink size={20} />
                Twitch-Kanal von Eiswolfth
              </a>

              {currentUser ? (
                <>
                  <div className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold">
                    <UserRound size={20} />
                    {currentUser.displayName}
                    {currentUser.isAdmin && (
                      <ShieldCheck size={17} className="text-primary" />
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold text-red-400 hover:bg-surface-elevated"
                  >
                    <LogOut size={20} />
                    Abmelden
                  </button>
                </>
              ) : (
                <Link
                  href="/api/auth/twitch"
                  className="flex items-center gap-3 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white"
                >
                  <LogIn size={20} />
                  Mit Twitch anmelden
                </Link>
              )}
            </div>
          </nav>
        )}
      </header>
    </>
  );
}
