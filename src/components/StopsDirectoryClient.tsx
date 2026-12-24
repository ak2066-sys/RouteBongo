"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  BusFront,
  Search,
  ShieldCheck,
  TrainFront,
  X,
} from "lucide-react";
import {
  findNearestBusStopsForQuery,
  searchUnifiedStops,
} from "@/lib/unifiedData";
import { useUnifiedDataset } from "@/lib/clientHooks";
import { KolkataMap } from "@/components/KolkataMap";
import type { UnifiedRoute, UnifiedStop } from "@/types/dataset";

const PAGE_SIZE = 48;

type ModalFilter = "ALL" | "OFFICIAL_WBTC" | "OTHER_GOVT" | "PRIVATE" | "MINIBUS" | "METRO";

function getRouteBucket(r: UnifiedRoute): Exclude<ModalFilter, "ALL"> {
  if (r.source === "metro" || r.op === "METRO") return "METRO";
  if (r.source === "official_wbtc") return "OFFICIAL_WBTC";
  if (r.kind === "government") return "OTHER_GOVT";
  if (r.op === "MINIBUS") return "MINIBUS";
  return "PRIVATE";
}

function getBucketChipClass(r: UnifiedRoute): string {
  const b = getRouteBucket(r);
  if (b === "OFFICIAL_WBTC")
    return "border-emerald-300 bg-emerald-50 text-emerald-950 hover:bg-emerald-600 hover:text-white";
  if (b === "OTHER_GOVT")
    return "border-blue-200 bg-blue-50 text-blue-950 hover:bg-blue-700 hover:text-white";
  if (b === "MINIBUS")
    return "border-teal-200 bg-teal-50 text-teal-950 hover:bg-teal-700 hover:text-white";
  if (b === "METRO")
    return "border-indigo-200 bg-indigo-50 text-indigo-950 hover:bg-indigo-700 hover:text-white";
  return "border-amber-200 bg-amber-50 text-amber-950 hover:bg-amber-600 hover:text-white";
}

export function StopsDirectoryClient() {
  const { dataset, error } = useUnifiedDataset();
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [activeStop, setActiveStop] = useState<UnifiedStop | null>(null);

  const stops = useMemo(() => {
    if (!dataset) return [];
    return searchUnifiedStops(dataset, query, 2500);
  }, [dataset, query]);

  const nearestFallback = useMemo(() => {
    if (!dataset || !query.trim() || stops.length > 0) return null;
    return findNearestBusStopsForQuery(dataset, query.trim(), 3);
  }, [dataset, query, stops.length]);

  // Pre-index stop -> unique routes passing through it (deduped by route code + op for clean chips)
  const routesByStop = useMemo(() => {
    const map = new Map<string, UnifiedRoute[]>();
    if (!dataset) return map;

    const seenByStop = new Map<string, Set<string>>();
    for (const route of dataset.routes) {
      const codeKey = `${route.code.toLowerCase()}|${getRouteBucket(route)}`;
      for (const sName of route.stops) {
        const k = sName.toLowerCase();
        let seen = seenByStop.get(k);
        if (!seen) {
          seen = new Set<string>();
          seenByStop.set(k, seen);
        }
        if (seen.has(codeKey)) continue;
        seen.add(codeKey);

        let arr = map.get(k);
        if (!arr) {
          arr = [];
          map.set(k, arr);
        }
        arr.push(route);
      }
    }

    // Sort Official WBTC first, then Metro, then Govt, then Private/Mini, numeric order
    const priority: Record<Exclude<ModalFilter, "ALL">, number> = {
      OFFICIAL_WBTC: 0,
      METRO: 1,
      OTHER_GOVT: 2,
      PRIVATE: 3,
      MINIBUS: 4,
    };
    for (const arr of map.values()) {
      arr.sort((a, b) => {
        const pa = priority[getRouteBucket(a)];
        const pb = priority[getRouteBucket(b)];
        if (pa !== pb) return pa - pb;
        return a.code.localeCompare(b.code, undefined, { numeric: true });
      });
    }

    return map;
  }, [dataset]);

  const mapStops = useMemo(() => {
    if (!dataset) return [];
    if (!query.trim()) return dataset.stops;
    return stops.filter(
      (s) => typeof s.lat === "number" && typeof s.lng === "number"
    );
  }, [dataset, stops, query]);

  const visible = stops.slice(0, visibleCount);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Search all Kolkata stops or aliases (e.g. Eden Gardens, Dharmatala)…"
            className="w-full rounded-xl border border-[#d6cfc0] bg-white py-2.5 pl-9 pr-3 text-sm focus:border-zinc-900 focus:outline-none"
          />
        </div>
        {dataset && (
          <span className="text-xs font-semibold text-zinc-600">
            Showing {visible.length} of {stops.length.toLocaleString()} stops (
            {dataset.meta.mappedStops} mapped on map)
          </span>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">
          {error}
        </div>
      )}

      <KolkataMap
        stops={mapStops}
        metroStations={dataset?.metroStations ?? []}
        showMetroPins
        onSelectFrom={(s) => setActiveStop(s)}
        onSelectTo={(s) => setActiveStop(s)}
        heightClass="h-[360px] sm:h-[420px]"
      />

      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[11px] font-semibold text-zinc-600">
        <span className="inline-flex items-center gap-1">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-[#0284c7] text-[9px] font-black text-white">M</span> Blue Line
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-[#059669] text-[9px] font-black text-white">M</span> Green Line
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-[#ea580c] text-[9px] font-black text-white">M</span> Orange Line
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-[#7c3aed] text-[9px] font-black text-white">M</span> Purple Line
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-[#ca8a04] text-[9px] font-black text-white">M</span> Yellow Line
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-zinc-900 text-[9px] text-[#facc15]">★</span> Major Hub
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-teal-600" /> Bus Stop
        </span>
      </div>

      {!dataset ? (
        <div className="rounded-2xl border border-[#e5e0d5] bg-white p-10 text-center text-sm font-semibold text-zinc-500">
          Loading Kolkata stops…
        </div>
      ) : (
        <>
          {stops.length === 0 && nearestFallback && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50/75 p-5 shadow-xs">
              <p className="text-sm font-extrabold text-zinc-900">
                No direct bus stop at {nearestFallback.referenceName}. Closest
                stops with bus routes:
              </p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                {nearestFallback.nearest.map((opt, idx) => (
                  <button
                    key={opt.stop.name}
                    type="button"
                    onClick={() => setActiveStop(opt.stop)}
                    className="flex flex-col items-start rounded-xl border border-amber-200 bg-white p-3 text-left transition hover:border-zinc-900"
                  >
                    <div className="flex items-center gap-1.5">
                      {idx === 0 && (
                        <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-white">
                          Closest
                        </span>
                      )}
                      <span className="font-mono text-xs font-extrabold text-amber-800">
                        {opt.distanceLabel} (~{opt.walkMinutes} min walk)
                      </span>
                    </div>
                    <span className="mt-1 text-sm font-extrabold text-zinc-900">
                      {opt.stop.name}
                    </span>
                    <span className="mt-1 text-[11px] font-semibold text-zinc-600">
                      See {opt.busCount} buses →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((stop) => {
              const servingRoutes = routesByStop.get(stop.name.toLowerCase()) ?? [];
              const previewRoutes = servingRoutes.slice(0, 6);
              const extraCount = Math.max(0, servingRoutes.length - previewRoutes.length);

              return (
                <article
                  key={stop.name}
                  className="flex flex-col justify-between rounded-2xl border border-[#e5e0d5] bg-white p-4 shadow-xs transition hover:border-amber-400 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-extrabold text-zinc-900">
                          {stop.name}
                        </h2>
                        {stop.bn && (
                          <p className="font-bn text-xs font-semibold text-amber-800">
                            {stop.bn}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 rounded-full bg-[#faf8f4] px-2 py-0.5 text-[10px] font-bold text-zinc-700">
                        {servingRoutes.length} bus{servingRoutes.length === 1 ? "" : "es"}
                      </span>
                    </div>

                    {stop.aliases.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {stop.aliases.map((alias) => (
                          <span
                            key={alias}
                            className="rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[10px] font-medium text-zinc-700"
                          >
                            {alias}
                          </span>
                        ))}
                      </div>
                    )}

                    {stop.nearestMetro && (
                      <p className="mt-2 inline-flex flex-wrap items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-900">
                        <TrainFront className="h-3 w-3 shrink-0" />
                        <span>
                          Metro: {stop.nearestMetro.station} ({stop.nearestMetro.line})
                        </span>
                        {stop.nearestMetro.distanceLabel && (
                          <span className="font-mono text-sky-700">
                            • {stop.nearestMetro.distanceLabel}
                            {stop.nearestMetro.walkMinutes
                              ? ` (~${stop.nearestMetro.walkMinutes} min walk)`
                              : ""}
                          </span>
                        )}
                      </p>
                    )}

                    {/* Instant inline route number preview */}
                    {previewRoutes.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {previewRoutes.map((r) => (
                          <Link
                            key={`${stop.name}-${r.slug}`}
                            href={`/route/${encodeURIComponent(r.slug)}`}
                            title={`${r.from} → ${r.to}`}
                            className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold transition ${getBucketChipClass(r)}`}
                          >
                            {r.code}
                          </Link>
                        ))}
                        {extraCount > 0 && (
                          <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-bold text-zinc-600">
                            +{extraCount} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveStop(stop)}
                    className="mt-3.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-2 text-xs font-bold text-[#facc15] transition hover:bg-zinc-800"
                  >
                    <BusFront className="h-3.5 w-3.5" />
                    See all {servingRoutes.length} buses through {stop.name}
                  </button>
                </article>
              );
            })}
          </div>

          {visibleCount < stops.length && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                className="rounded-xl bg-zinc-900 px-6 py-2.5 text-xs font-bold text-[#facc15] hover:bg-zinc-800"
              >
                Load more stops ({stops.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      )}

      {activeStop && (
        <StopRoutesModal
          stop={activeStop}
          routes={routesByStop.get(activeStop.name.toLowerCase()) ?? []}
          onClose={() => setActiveStop(null)}
        />
      )}
    </div>
  );
}

function StopRoutesModal({
  stop,
  routes,
  onClose,
}: {
  stop: UnifiedStop;
  routes: UnifiedRoute[];
  onClose: () => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [filter, setFilter] = useState<ModalFilter>("ALL");
  const [routeSearch, setRouteSearch] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();

    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };
    dialog.addEventListener("close", handleClose);

    let cleanupPointer: (() => void) | undefined;
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };
      let pressedOutside = false;
      const onDown = (e: PointerEvent) => {
        pressedOutside = outside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && outside(e)) dialog.close();
      };
      dialog.addEventListener("pointerdown", onDown);
      dialog.addEventListener("pointerup", onUp);
      cleanupPointer = () => {
        dialog.removeEventListener("pointerdown", onDown);
        dialog.removeEventListener("pointerup", onUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      cleanupPointer?.();
    };
  }, [onClose]);

  const counts = useMemo(() => {
    const c: Record<ModalFilter, number> = {
      ALL: routes.length,
      OFFICIAL_WBTC: 0,
      OTHER_GOVT: 0,
      PRIVATE: 0,
      MINIBUS: 0,
      METRO: 0,
    };
    for (const r of routes) c[getRouteBucket(r)]++;
    return c;
  }, [routes]);

  const filtered = useMemo(() => {
    const q = routeSearch.trim().toLowerCase().replace(/[\s\-_/]+/g, "");
    return routes.filter((r) => {
      if (filter !== "ALL" && getRouteBucket(r) !== filter) return false;
      if (!q) return true;
      const codeNorm = r.code.toLowerCase().replace(/[\s\-_/]+/g, "");
      return (
        codeNorm.includes(q) ||
        r.from.toLowerCase().includes(routeSearch.trim().toLowerCase()) ||
        r.to.toLowerCase().includes(routeSearch.trim().toLowerCase())
      );
    });
  }, [routes, filter, routeSearch]);

  const ALL_FILTER_BTNS: { key: ModalFilter; label: string }[] = [
    { key: "ALL", label: `All (${counts.ALL})` },
    { key: "OFFICIAL_WBTC", label: `Official WBTC (${counts.OFFICIAL_WBTC})` },
    { key: "OTHER_GOVT", label: `Other Govt (${counts.OTHER_GOVT})` },
    { key: "PRIVATE", label: `Private (${counts.PRIVATE})` },
    { key: "MINIBUS", label: `Minibus (${counts.MINIBUS})` },
    { key: "METRO", label: `Metro (${counts.METRO})` },
  ];
  const FILTER_BTNS = ALL_FILTER_BTNS.filter(
    (f) => f.key === "ALL" || counts[f.key] > 0
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as React.DialogHTMLAttributes<HTMLDialogElement>)}
      className="m-auto w-[min(95vw,760px)] max-h-[88vh] overflow-hidden rounded-3xl border border-[#e5e0d5] bg-[#faf8f4] p-0 text-zinc-900 shadow-2xl"
    >
      <div className="flex max-h-[88vh] flex-col">
        {/* Sticky modal header */}
        <div className="border-b border-[#e5e0d5] bg-white px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#facc15]">
                <BusFront className="h-3 w-3" />
                {routes.length} routes pass through here
              </span>
              <h1
                id={titleId}
                className="mt-1.5 text-xl font-extrabold text-zinc-900 sm:text-2xl"
              >
                {stop.name}{" "}
                {stop.bn && (
                  <span className="font-bn text-lg font-bold text-amber-700">
                    {stop.bn}
                  </span>
                )}
              </h1>
              {stop.nearestMetro && (
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-900">
                  <TrainFront className="h-3.5 w-3.5 text-sky-700" />
                  Nearest Metro: {stop.nearestMetro.station} (
                  {stop.nearestMetro.line} Line)
                  {stop.nearestMetro.distanceLabel
                    ? ` • ${stop.nearestMetro.distanceLabel} (~${stop.nearestMetro.walkMinutes} min walk)`
                    : ""}
                </p>
              )}
            </div>

            <form method="dialog">
              <button
                type="submit"
                autoFocus
                aria-label="Close buses modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 text-zinc-700 transition hover:bg-zinc-200"
              >
                <X className="h-5 w-5" />
              </button>
            </form>
          </div>

          <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {FILTER_BTNS.map((b) => (
                <button
                  key={b.key}
                  type="button"
                  onClick={() => setFilter(b.key)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                    filter === b.key
                      ? "border-zinc-900 bg-zinc-900 text-[#facc15]"
                      : "border-[#d6cfc0] bg-[#faf8f4] text-zinc-700 hover:border-amber-400"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-52">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={routeSearch}
                onChange={(e) => setRouteSearch(e.target.value)}
                placeholder="Filter bus no.…"
                className="w-full rounded-lg border border-[#d6cfc0] bg-white py-1.5 pl-8 pr-2.5 text-xs focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Scrollable route number grid */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-bold text-zinc-600">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-emerald-700" />
              Green = Official WBTC
            </span>
            <span className="text-blue-800">Blue = Other Govt</span>
            <span className="text-amber-700">Amber = Private</span>
            <span className="text-teal-700">Teal = Minibus</span>
            <span className="text-indigo-700">Indigo = Metro</span>
          </div>

          {filtered.length === 0 ? (
            <p className="py-8 text-center text-sm font-medium text-zinc-500">
              No matching routes for this filter.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {filtered.map((r) => (
                <Link
                  key={r.slug}
                  href={`/route/${encodeURIComponent(r.slug)}`}
                  className={`flex flex-col rounded-xl border p-2.5 transition ${getBucketChipClass(r)}`}
                >
                  <span className="font-mono text-sm font-extrabold leading-tight">
                    {r.code}
                  </span>
                  <span className="mt-1 line-clamp-1 text-[10px] font-medium opacity-80">
                    {r.from} → {r.to}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
