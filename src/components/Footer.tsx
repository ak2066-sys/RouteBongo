import Link from "next/link";
import { Info } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-14 border-t border-[#e5e0d5] bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-lg space-y-2">
            <div className="flex items-center gap-2.5 text-sm font-bold text-zinc-900">
              <span className="inline-flex h-8 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white px-0.5 ring-1 ring-[#e5e0d5]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/routebongo-logo.png"
                  alt="RouteBongo logo"
                  className="h-full w-full object-contain mix-blend-multiply"
                />
              </span>
              <span>RouteBongo</span>
              <span className="font-bn text-xs font-semibold text-amber-700">
                রুটবঙ্গ
              </span>
              <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-900">
                Kolkata, One Route at a Time.
              </span>
            </div>
            <p className="text-xs leading-relaxed text-zinc-600">
              Built for visitors navigating Kolkata without knowing Bengali.
              Because Kolkata bus authorities do not publish open real-time
              timetables for all private routes, times shown here are honest{" "}
              <strong>frequency bands and traffic-based estimates</strong>{" "}
              refined by community sightings.
            </p>
          </div>

          <div className="flex flex-wrap gap-6 text-xs font-semibold text-zinc-700">
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Explore
              </span>
              <Link href="/" className="hover:text-amber-700">
                Journey Planner
              </Link>
              <Link href="/routes" className="hover:text-amber-700">
                All Bus Routes
              </Link>
              <Link href="/stops" className="hover:text-amber-700">
                Stops & Local Aliases
              </Link>
              <Link href="/phrases" className="hover:text-amber-700">
                Conductor Phrases
              </Link>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Official Live Apps
              </span>
              <a
                href="https://www.yatrisathi.in/open"
                target="_blank"
                rel="noreferrer"
                className="hover:text-amber-700"
              >
                Yatri Sathi Open Portal ↗
              </a>
              <a
                href="https://wbtconline.in/"
                target="_blank"
                rel="noreferrer"
                className="hover:text-amber-700"
              >
                WBTC Official Portal ↗
              </a>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-2 rounded-lg border border-[#e5e0d5] bg-[#faf8f4] px-3 py-2 text-[11px] text-zinc-600">
          <Info className="h-3.5 w-3.5 shrink-0 text-amber-700" />
          <span>
            Verified government routes imported directly from{" "}
            <a
              href="https://wbtconline.in/wbtc-city-bus-routes"
              target="_blank"
              rel="noreferrer"
              className="font-semibold underline hover:text-amber-700"
            >
              wbtconline.in
            </a>{" "}
            (132 official WBTC routes / 264 directions), combined with cleaned local Kolkata private/minibus routes &amp; 5 Metro lines. Community-listed routes are clearly badged so you know what is officially verified. Check-ins persist in your browser (<code className="rounded bg-zinc-200/70 px-1 py-0.5 font-mono text-[10px]">localStorage</code>); Postgres/PostGIS schema is in{" "}
            <code className="rounded bg-zinc-200/70 px-1 py-0.5 font-mono text-[10px]">
              sql/schema.sql
            </code>
            .
          </span>
        </div>
      </div>
    </footer>
  );
}
