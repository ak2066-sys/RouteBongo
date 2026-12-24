"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Clock, Menu, X } from "lucide-react";
import { useKolkataIST } from "@/lib/clientHooks";

const NAV_LINKS = [
  { href: "/", label: "Find Route" },
  { href: "/routes", label: "All Routes" },
  { href: "/stops", label: "Stops & Map" },
  { href: "/phrases", label: "Phrases" },
];

export function Header() {
  const pathname = usePathname();
  const ist = useKolkataIST();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#e5e0d5] bg-[#faf8f4]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-lg"
        >
          <span className="flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/80 px-1 shadow-xs ring-1 ring-[#e5e0d5] transition-transform group-hover:scale-105">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/routebongo-logo.png"
              alt="RouteBongo logo — Howrah Bridge and Kolkata bus"
              className="h-full w-full object-contain mix-blend-multiply"
            />
          </span>
          <div className="leading-tight">
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-extrabold tracking-tight text-zinc-900">
                RouteBongo
              </span>
              <span className="font-bn text-xs font-semibold text-amber-700">
                রুটবঙ্গ
              </span>
            </div>
            <p className="text-[11px] font-medium text-zinc-500">
              Kolkata, One Route at a Time.
            </p>
          </div>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_LINKS.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-zinc-900 text-[#facc15]"
                    : "text-zinc-700 hover:bg-amber-100/70 hover:text-zinc-900"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {ist && (
            <div
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold sm:flex ${
                ist.trafficBand === "lateNight"
                  ? "border-rose-200 bg-rose-50 text-rose-800"
                  : ist.trafficBand === "peak"
                  ? "border-amber-300 bg-amber-50 text-amber-900"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
              title="Current Kolkata (IST) time & traffic estimate"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{ist.timeLabel} IST</span>
              <span className="hidden lg:inline opacity-75">
                • {ist.trafficBand === "peak" ? "Peak" : ist.trafficBand === "lateNight" ? "Late Night" : "Normal"}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#e5e0d5] bg-white text-zinc-800 md:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#e5e0d5] bg-white px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                    active
                      ? "bg-zinc-900 text-[#facc15]"
                      : "text-zinc-700 hover:bg-amber-50"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            {ist && (
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-[#e5e0d5] bg-[#faf8f4] px-3 py-2 text-xs font-medium text-zinc-700">
                <Clock className="h-3.5 w-3.5 text-amber-700" />
                <span>
                  {ist.timeLabel} IST — {ist.trafficLabel}
                </span>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
