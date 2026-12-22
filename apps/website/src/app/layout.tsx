
import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { connection } from "next/server";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import SiteHeader from "@/components/SiteHeader";
import {
  getCurrentUser,
  hasAnyViewPermission,
  isAdmin,
} from "@/lib/auth";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Eiswolfth – Achievement-System",
  description:
    "Entdecke Achievements, Fortschritte und die Community von Eiswolfth.",
};

async function AuthenticatedSiteHeader() {
  await connection();

  const user = await getCurrentUser();

  const [canAccessAdmin, admin] = user
    ? await Promise.all([
        hasAnyViewPermission(),
        isAdmin(),
      ])
    : [false, false];

  const currentUser = user
    ? {
        displayName:
          user.displayName ?? user.username ?? "Twitch-Benutzer",
        isAdmin: admin,
        canAccessAdmin,
      }
    : null;

  return <SiteHeader currentUser={currentUser} />;
}

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="de"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider>
          <Suspense fallback={null}>
            <AuthenticatedSiteHeader />
          </Suspense>

          <div className="ml-0 flex-1 transition-[margin] duration-300 md:ml-[var(--sidebar-width,260px)]">
            {children}

            <footer className="w-full border-t border-border py-5">
              <div className="mx-auto flex max-w-7xl justify-center gap-6 px-6">
                <a
                  href="https://rahft.com/talents/eiswolfth/#imprint"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-muted transition-colors hover:text-foreground"
                >
                  Impressum
                </a>

                <Link
                  href="/datenschutz"
                  className="text-sm text-muted transition-colors hover:text-foreground"
                >
                  Datenschutz
                </Link>
              </div>
            </footer>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
