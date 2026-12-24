"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BusFront,
  MapPin,
  Radio,
  Search,
  ShieldCheck,
  Snowflake,
  TrainFront,
} from "lucide-react";
import {
  filterRoutesByQuery,
  findNearestBusStopsForQuery,
  getOperatingWindow,
} from "@/lib/unifiedData";
import { useUnifiedDataset } from "@/lib/clientHooks";
import { BusVisualBadge } from "@/components/BusVisualBadge";
import type { UnifiedRoute } from "@/types/dataset";

type TileFilter = "ALL" | "OFFICIAL_WBTC" | "OTHER_GOVT" | "PRIVATE" | "MINIBUS" | "METRO";

function getTileBucket(r: UnifiedRoute): Exclude<TileFilter, "ALL"> {
  if (r.source === "metro" || r.op === "METRO") return "METRO";
  if (r.source === "official_wbtc") return "OFFICIAL_WBTC";
  if (r.kind === "government") return "OTHER_GOVT";
  if (r.op === "MINIBUS") return "MINIBUS";
  return "PRIVATE";
}

function getCardBadge(r: UnifiedRoute): { label: string; className: string } {
  const bucket = getTileBucket(r);
  switch (bucket) {
    case "OFFICIAL_WBTC":
      return {
        label: "Official WBTC (Govt) ✓",
        className: "border-emerald-300 bg-emerald-50 text-emerald-900",
      };
    case "OTHER_GOVT":
      return {
        label: "Govt Bus (Community)",
        className: "border-blue-200 bg-blue-50 text-blue-900",
      };
    case "MINIBUS":
      return {
        label: "Private Minibus",
        className: "border-teal-200 bg-teal-50 text-teal-900",
      };
    case "METRO":
      return {
        label: "Kolkata Metro",
        className: "border-indigo-200 bg-indigo-50 text-indigo-900",
      };
    default:
      return {
        label: "Private Bus",
        className: "border-amber-200 bg-amber-50 text-amber-900",
      };
  }
}

const TILE_META: {
  key: TileFilter;
  title: string;
  subtitle: string;
  activeClass: string;
  dotClass: string;
}[] = [
  {
    key: "ALL",
    title: "All Routes",
    subtitle: "Govt, Private & Metro",
    activeClass: "border-zinc-900 bg-zinc-900 text-[#facc15]",
    dotClass: "bg-zinc-900",
  },
  {
    key: "OFFICIAL_WBTC",
    title: "Official WBTC (Govt)",
    subtitle: "Verified wbtconline.in",
    activeClass: "border-emerald-700 bg-emerald-700 text-white",
    dotClass: "bg-emerald-600",
  },
  {
    key: "OTHER_GOVT",
    title: "Other Govt Buses",
    subtitle: "Community-listed govt",
    activeClass: "border-blue-700 bg-blue-700 text-white",
    dotClass: "bg-blue-600",
  },
  {
    key: "PRIVATE",
    title: "Private Buses",
    subtitle: "Independent operators",
    activeClass: "border-amber-600 bg-amber-600 text-white",
    dotClass: "bg-amber-500",
  },
  {
    key: "MINIBUS",
    title: "Private Minibuses",
    subtitle: "Compact city minibuses",
    activeClass: "border-teal-700 bg-teal-700 text-white",
    dotClass: "bg-teal-600",
  },
  {
    key: "METRO",
    title: "Kolkata Metro",
    subtitle: "5 lines (both ways)",
    activeClass: "border-indigo-700 bg-indigo-700 text-white",
    dotClass: "bg-indigo-600",
  },
];

const PAGE_SIZE = 48;

export function RoutesDirectoryClient() {
  const searchParams = useSearchParams();
  const { dataset, error } = useUnifiedDataset();
  const [tile, setTile] = useState<TileFilter>("ALL");
  const [acOnly, setAcOnly] = useState(false);
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const counts = useMemo(() => {
    const map: Record<TileFilter, number> = {
      ALL: 0,
      OFFICIAL_WBTC: 0,
      OTHER_GOVT: 0,
      PRIVATE: 0,
      MINIBUS: 0,
      METRO: 0,
    };
    let ac = 0;
    if (dataset) {
      map.ALL = dataset.routes.length;
      for (const r of dataset.routes) {
        map[getTileBucket(r)]++;
        if (r.op === "AC_VOLVO") ac++;
      }
    }
    return { ...map, AC: ac };
  }, [dataset]);

  const filtered = useMemo(() => {
    if (!dataset) return [];
    return filterRoutesByQuery(dataset, query, "ALL").filter(({ route }) => {
      if (tile !== "ALL" && getTileBucket(route) !== tile) return false;
      if (acOnly && route.op !== "AC_VOLVO") return false;
      return true;
    });
  }, [dataset, query, tile, acOnly]);

  const nearestFallback = useMemo(() => {
    if (!dataset || !query.trim() || filtered.length > 0) return null;
    return findNearestBusStopsForQuery(dataset, query.trim(), 3);
  }, [dataset, query, filtered.length]);

  const visible = filtered.slice(0, visibleCount);

  return (
    <div className="space-y-5">
      {/* Mutually-exclusive category tiles (sum to exact total!) */}
      <div
        role="group"
        aria-label="Filter routes by operator type"
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6"
      >
        {TILE_META.map((t) => {
          const active = tile === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setTile(t.key);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`flex flex-col items-start rounded-2xl border p-3 text-left transition ${
                active
                  ? `${t.activeClass} shadow-sm`
                  : "border-[#e5e0d5] bg-white text-zinc-900 hover:border-amber-400 hover:bg-amber-50/40"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="flex items-center gap-1.5 text-[11px] font-bold">
                  {t.key === "METRO" ? (
                    <TrainFront className="h-3.5 w-3.5" />
                  ) : t.key === "OFFICIAL_WBTC" ? (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  ) : (
                    <BusFront className="h-3.5 w-3.5" />
                  )}
                  <span className="sr-only">{t.title}</span>
                </span>
                <span className="font-mono text-base font-extrabold leading-none">
                  {dataset ? counts[t.key].toLocaleString() : "—"}
                </span>
              </div>
              <span className="mt-2 text-xs font-extrabold leading-tight">
                {t.title}
              </span>
              <span
                className={`mt-0.5 text-[10px] font-medium ${
                  active ? "opacity-85" : "text-zinc-500"
                }`}
              >
                {t.subtitle}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search bar + AC/Volvo modifier toggle */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Search stop (e.g. Dakshineswar, Eden Gardens) or bus…"
            className="w-full rounded-xl border border-[#d6cfc0] bg-white py-2.5 pl-9 pr-3 text-sm focus:border-zinc-900 focus:outline-none"
          />
        </div>

        <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-bold text-sky-900 transition hover:bg-sky-100">
          <input
            type="checkbox"
            checked={acOnly}
            onChange={(e) => {
              setAcOnly(e.target.checked);
              setVisibleCount(PAGE_SIZE);
            }}
            className="accent-sky-700"
          />
          <Snowflake className="h-3.5 w-3.5 text-sky-700" />
          <span>AC / Volvo only ({dataset ? counts.AC : "—"})</span>
        </label>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">
          {error}
        </div>
      )}

      {!dataset && !error ? (
        <div className="rounded-2xl border border-[#e5e0d5] bg-white p-10 text-center text-sm font-semibold text-zinc-500">
          Loading all official WBTC, private &amp; Metro routes…
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600">
            <span>
              Showing <strong>{visible.length}</strong> of{" "}
              <strong>{filtered.length.toLocaleString()}</strong> route
              {filtered.length === 1 ? "" : "s"}
              {tile !== "ALL" && (
                <>
                  {" "}
                  in{" "}
                  <strong className="text-zinc-900">
                    {TILE_META.find((t) => t.key === tile)?.title}
                  </strong>
                </>
              )}
              {acOnly && (
                <>
                  {" "}
                  (<strong>AC / Volvo only</strong>)
                </>
              )}
              {query.trim() && (
                <>
                  {" "}
                  passing through or matching{" "}
                  <strong className="text-zinc-900">&ldquo;{query.trim()}&rdquo;</strong>
                </>
              )}
            </span>
            {(query.trim() || tile !== "ALL" || acOnly) && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setTile("ALL");
                  setAcOnly(false);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="font-bold text-amber-700 hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="space-y-4">
              {nearestFallback ? (
                <div className="rounded-2xl border border-amber-300 bg-amber-50/75 p-5 shadow-xs sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#facc15]">
                        <MapPin className="h-3 w-3" />
                        No direct bus stop at {nearestFallback.referenceName}
                      </span>
                      <h2 className="mt-2 text-base font-extrabold text-zinc-900 sm:text-lg">
                        Nearest bus stops to {nearestFallback.referenceName}
                        {nearestFallback.referenceBn && (
                          <span className="font-bn ml-2 text-sm font-bold text-amber-800">
                            {nearestFallback.referenceBn}
                          </span>
                        )}
                      </h2>
                      <p className="mt-0.5 text-xs text-zinc-700">
                        Pick the closest stop below to see every bus passing
                        through it (with approximate walking distance):
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {nearestFallback.nearest.map((opt, idx) => (
                      <button
                        key={opt.stop.name}
                        type="button"
                        onClick={() => {
                          setQuery(opt.stop.name);
                          setTile("ALL");
                          setAcOnly(false);
                          setVisibleCount(PAGE_SIZE);
                        }}
                        className="flex flex-col items-start justify-between rounded-xl border border-amber-200 bg-white p-3.5 text-left shadow-xs transition hover:border-zinc-900 hover:shadow-md"
                      >
                        <div>
                          <div className="flex w-full items-center gap-1.5">
                            {idx === 0 && (
                              <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[9px] font-extrabold uppercase text-white">
                                Closest
                              </span>
                            )}
                            <span className="font-mono text-xs font-extrabold text-amber-800">
                              {opt.distanceLabel} (~{opt.walkMinutes} min walk)
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm font-extrabold text-zinc-900">
                            {opt.stop.name}
                          </p>
                          {opt.stop.bn && (
                            <p className="font-bn text-xs font-semibold text-amber-700">
                              {opt.stop.bn}
                            </p>
                          )}
                        </div>
                        <span className="mt-2.5 inline-flex items-center rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-bold text-[#facc15]">
                          Show {opt.busCount} bus{opt.busCount === 1 ? "" : "es"} →
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#d6cfc0] bg-white p-10 text-center">
                  <MapPin className="mx-auto h-7 w-7 text-amber-600" />
                  <p className="mt-2 text-sm font-bold text-zinc-900">
                    No route matches your current filter
                    {query.trim() ? ` for “${query.trim()}”` : ""}.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setTile("ALL");
                      setAcOnly(false);
                    }}
                    className="mt-3 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-bold text-[#facc15]"
                  >
                    Show across All Routes
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {visible.map(({ route, matchedStops }) => {
                const badge = getCardBadge(route);
                const ops = getOperatingWindow(route.op);
                return (
                  <Link
                    key={route.slug}
                    href={`/route/${encodeURIComponent(route.slug)}`}
                    className="group flex flex-col justify-between rounded-2xl border border-[#e5e0d5] bg-white p-5 shadow-xs transition hover:border-amber-400 hover:shadow-md"
                  >
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <BusVisualBadge
                          busNumber={route.code}
                          bodyColorHex={route.bodyColor}
                          stripeColorHex={route.stripeColor}
                          size="md"
                        />
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                          {route.op === "AC_VOLVO" && (
                            <span className="inline-flex items-center gap-0.5 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-900">
                              <Snowflake className="h-3 w-3" />
                              AC
                            </span>
                          )}
                        </div>
                      </div>

                      {matchedStops.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {matchedStops.slice(0, 3).map((s) => (
                            <span
                              key={s}
                              className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-900"
                            >
                              <MapPin className="h-3 w-3" />
                              Passes through: {s}
                            </span>
                          ))}
                        </div>
                      )}

                      <h2 className="mt-3 text-base font-extrabold text-zinc-900 group-hover:text-amber-800">
                        {route.from} → {route.to}
                      </h2>
                      {route.boardTextBn && (
                        <p className="font-bn mt-0.5 text-sm font-semibold text-amber-800">
                          {route.boardTextBn}
                        </p>
                      )}
                      <p className="mt-1.5 line-clamp-2 text-xs text-zinc-600">
                        {route.stops.join(" • ")}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0ece3] pt-3 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-zinc-700">
                          {route.stopCount} stops • ~{route.estKm} km
                        </span>
                        <span className="text-zinc-400">•</span>
                        <span className="text-zinc-500">{ops.freqLabel}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        {route.supportsLiveApp && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            <Radio className="h-3 w-3" />
                            Live App
                          </span>
                        )}
                        <span className="font-mono font-bold text-zinc-900">
                          ₹{route.fareMin}–₹{route.fareMax}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {visibleCount < filtered.length && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                className="rounded-xl bg-zinc-900 px-6 py-2.5 text-xs font-bold text-[#facc15] transition hover:bg-zinc-800"
              >
                Load more routes ({filtered.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
