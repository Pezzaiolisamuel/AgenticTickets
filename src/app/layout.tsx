import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  title: "SupportPilot AI",
  description: "AI support workflow portfolio built with Next.js and Supabase.",
};

const navigation = [
  { href: "/", label: "Home" },
  { href: "/new-ticket", label: "New Ticket" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/tickets", label: "Tickets" },
  { href: "/knowledge-base", label: "Knowledge Base" },
  { href: "/kb-gaps", label: "KB Gaps" },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-slate-950 text-slate-100">
        <div className="min-h-screen">
          <header className="border-b border-slate-800 bg-slate-950/95 backdrop-blur">
            <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <Link href="/" className="text-lg font-semibold text-white">
                SupportPilot AI
              </Link>

              <nav className="flex flex-wrap gap-2 text-sm text-slate-300">
                {navigation.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="rounded-full px-3 py-2 transition hover:bg-slate-800 hover:text-white"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
          </header>

          {children}
        </div>
      </body>
    </html>
  );
}
