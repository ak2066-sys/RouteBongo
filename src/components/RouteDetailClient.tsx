"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  ExternalLink,
  MessageSquareText,
  Radio,
  TrainFront,
} from "lucide-react";
import {
  METRO_INTERCHANGES,
  METRO_LINE_REFS,
  METRO_RAIL_CONNECTIONS,
  buildStopLookup,
  estimateDuration,
  getMetroInterchangeAt,
  getOperatingWindow,
} from "@/lib/unifiedData";
import { useKolkataIST, useUnifiedDataset } from "@/lib/clientHooks";
import { BusVisualBadge } from "@/components/BusVisualBadge";
import { ConductorCardModal } from "@/components/ConductorCardModal";
import { CrowdCheckIn } from "@/components/CrowdCheckIn";
import { KolkataMap } from "@/components/KolkataMap";
import type { UnifiedStop } from "@/types/dataset";

interface RouteDetailClientProps {
  slug: string;
}

export function RouteDetailClient({ slug }: RouteDetailClientProps) {
  const { dataset, error } = useUnifiedDataset();
  const ist = useKolkataIST();
  const [conductorStop, setConductorStop] = useState<{
    name: string;
    bn?: string;
  } | null>(null);

  const decodedSlug = decodeURIComponent(slug).toLowerCase();

  const route = useMemo(() => {
    if (!dataset) return null;
  return (
      dataset.routes.find((r) => r.slug.toLowerCase() === decodedSlug) ?? null
    );
  }, [dataset, decodedSlug]);

  const returnRoute = useMemo(() => {
    if (!dataset || !route) return null;
  return (
      dataset.routes.find(
        (r) =>
          r.slug !== route.slug &&
          r.code.toLowerCase() === route.code.toLowerCase() &&
          r.op === route.op
      ) ?? null
    );
  }, [dataset, route]);

  const stopLookup = useMemo(
    () => (dataset ? buildStopLookup(dataset) : new Map<string, UnifiedStop>()),
    [dataset]
  );

  if (error) {
  return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-semibold text-rose-800">
        {error}
      </div>
    );
  }

  if (!dataset) {
  return (
      <div className="rounded-3xl border border-[#e5e0d5] bg-white p-10 text-center text-sm font-semibold text-zinc-500">
        Loading route details…
      </div>
    );
  }

  if (!route) {
  return (
      <div className="rounded-3xl border border-dashed border-[#d6cfc0] bg-white p-10 text-center">
        <p className="text-base font-bold text-zinc-900">
          Route “{slug}” was not found.
        </p>
        <Link
          href="/routes"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-bold text-[#facc15]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Browse all {dataset.meta.totalRoutes.toLocaleString()} routes
        </Link>
      </div>
    );
  }

  const ops = getOperatingWindow(route.op);
  const dur = estimateDuration(route.estKm, route.op === "METRO");
  const isPeak = ist?.trafficBand === "peak";

  const enrichedStops = route.stops.map((name, idx) => {
    const info = stopLookup.get(name.toLowerCase());
    return {
      name,
      idx,
      info,
      estKmFromStart: Number((idx * 0.85).toFixed(1)),
    };
  });

  const mappedRouteStops = enrichedStops
    .map((e) => e.info)
    .filter(
      (s): s is UnifiedStop & { lat: number; lng: number } =>
        Boolean(s) && typeof s?.lat === "number" && typeof s?.lng === "number"
    );

  const uniqueMapped = Array.from(
    new Map(mappedRouteStops.map((s) => [s.name, s])).values()
  );

  const polylineCoords = mappedRouteStops.map(
    (s) => [s.lat, s.lng] as [number, number]
  );

  const unmappedStopNames = enrichedStops
    .filter((e) => !e.info || typeof e.info.lat !== "number" || typeof e.info.lng !== "number")
    .map((e) => e.name);

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl border border-[#e5e0d5] bg-white shadow-sm">
        <div className="border-b border-[#f0ece3] p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <BusVisualBadge
                busNumber={route.code}
                bodyColorHex={route.bodyColor}
                stripeColorHex={route.stripeColor}
                size="lg"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                      route.source === "official_wbtc"
                        ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                        : route.source === "metro"
                        ? "border-indigo-200 bg-indigo-50 text-indigo-900"
                        : route.kind === "government"
                        ? "border-blue-200 bg-blue-50 text-blue-900"
                        : route.op === "MINIBUS"
                        ? "border-teal-200 bg-teal-50 text-teal-900"
                        : "border-amber-200 bg-amber-50 text-amber-900"
                    }`}
                  >
                    {route.source === "official_wbtc"
                      ? "Official WBTC (Govt) ✓"
                      : route.source === "metro"
                      ? "Kolkata Metro"
                      : route.kind === "government"
                      ? "Govt Bus (Community)"
                      : route.op === "MINIBUS"
                      ? "Private Minibus"
                      : "Private Bus"}
                  </span>
                  {route.op === "AC_VOLVO" && (
                    <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-900">
                      AC / Volvo
                    </span>
                  )}
                  <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold text-zinc-700">
                    {route.stopCount} stops • ~{route.estKm} km
                  </span>
                </div>
                <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl">
                  {route.from} → {route.to}
                </h1>
                {route.boardTextBn && (
                  <p className="font-bn mt-1 text-base font-bold text-amber-800">
                    {route.boardTextBn}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {returnRoute && (
                <Link
                  href={`/route/${encodeURIComponent(returnRoute.slug)}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-900/15 bg-zinc-900 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-zinc-800"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 text-[#facc15]" />
                  Return Direction
                </Link>
              )}
              <button
                type="button"
                onClick={() =>
                  setConductorStop({
                    name: route.to,
                    bn: stopLookup.get(route.to.toLowerCase())?.bn,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#facc15] px-4 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-amber-400"
              >
                <MessageSquareText className="h-4 w-4" />
                {route.op === "METRO" ? "Show Station Card" : "Show Conductor Card"}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px bg-[#e5e0d5] sm:grid-cols-4">
          <div className="bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              Est. Frequency
            </p>
            <p className="mt-1 text-sm font-extrabold text-zinc-900">
              {ops.freqLabel}
            </p>
            <p className="text-xs text-zinc-500">Estimated (no timetable)</p>
          </div>
          <div className="bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              Operating Window
            </p>
            <p className="mt-1 text-sm font-extrabold text-zinc-900">
              {ops.windowLabel}
            </p>
            <p className="text-xs text-zinc-500">Approximate IST hours</p>
          </div>
          <div className="bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              Full Trip Time
            </p>
            <p className="mt-1 text-sm font-extrabold text-zinc-900">
              {isPeak
                ? `${dur.peak[0]}–${dur.peak[1]} min`
                : `${dur.offPeak[0]}–${dur.offPeak[1]} min`}
            </p>
            <p className="text-xs text-zinc-500">
              {isPeak ? "Peak traffic" : "Off-peak estimate"}
            </p>
          </div>
          <div className="bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              Est. Cash Fare
            </p>
            <p className="mt-1 text-sm font-extrabold text-zinc-900">
              ₹{route.fareMin} – ₹{route.fareMax}
            </p>
            <p className="text-xs text-zinc-500">Carry ₹10 / ₹20 notes</p>
          </div>
        </div>
      </section>

      {/* Metro Interchange Summary Strip */}
      {route.op === "METRO" && (
        <section className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 sm:p-5">
          <div className="flex items-start gap-2.5">
            <ArrowLeftRight className="mt-0.5 h-5 w-5 shrink-0 text-indigo-700" />
            <div>
              <h2 className="text-sm font-extrabold text-indigo-950">
                Metro Interchanges on This Line
              </h2>
              <p className="mt-0.5 text-xs text-indigo-900">
                Switch lines at these stations to reach other parts of Kolkata on
                the same Metro network:
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {METRO_INTERCHANGES.filter((ix) =>
                  route.stops.some(
                    (s) =>
                      s.split("(")[0].trim().toLowerCase() ===
                      ix.station.split("(")[0].trim().toLowerCase()
                  )
                ).map((ix) => {
                  const otherLines = ix.lines.filter(
                    (l) => !route.code.toLowerCase().includes(l.toLowerCase())
                  );
  return (
                    <div
                      key={ix.station}
                      className="flex flex-wrap items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs"
                    >
                      <span className="font-extrabold text-zinc-900">
                        {ix.station}:
                      </span>
                      <span className="text-zinc-600">change here to</span>
                      {otherLines.map((l) => {
                        const ref = METRO_LINE_REFS[l];
  return (
                          <Link
                            key={l}
                            href={`/route/${ref.slug}`}
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white transition hover:opacity-90"
                            style={{ backgroundColor: ref.colorHex }}
                          >
                            <TrainFront className="h-3 w-3" />
                            {ref.label} →
                          </Link>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Live tracking banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e5e0d5] bg-white px-5 py-4">
        <div className="flex items-start gap-3">
          <Radio
            className={`mt-0.5 h-5 w-5 shrink-0 ${
              route.supportsLiveApp ? "text-emerald-600" : "text-amber-600"
            }`}
          />
          <div>
            <p className="text-sm font-bold text-zinc-900">
              {route.supportsLiveApp
                ? "May be trackable on Yatri Sathi / Pathadisha"
                : "No official live GPS feed — use community check-ins below"}
            </p>
            <p className="text-xs text-zinc-600">{route.visualCue}</p>
          </div>
        </div>
        <a
          href="https://www.yatrisathi.in/open"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-[#faf8f4] px-3 py-2 text-xs font-bold text-zinc-800 hover:bg-amber-50"
        >
          Yatri Sathi
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* Interactive route map */}
      {uniqueMapped.length >= 1 && (
        <section className="rounded-2xl border border-[#e5e0d5] bg-white p-4 shadow-xs sm:p-5">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-zinc-900">
              Route Map ({uniqueMapped.length} of {route.stops.length} stops mapped)
            </h2>
            {unmappedStopNames.length === 0 ? (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                All {route.stops.length} stops plotted ✓
              </span>
            ) : (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                {unmappedStopNames.length} stop{unmappedStopNames.length === 1 ? "" : "s"} awaiting coordinates
              </span>
            )}
          </div>
          <p className="mb-3 text-xs text-zinc-500">
            {route.op === "METRO"
              ? "Showing exact official Kolkata Metro station locations along this corridor."
              : "Numbered pins follow the exact stop sequence; dashed blue lines connect to the nearest Kolkata Metro station."}
            {unmappedStopNames.length > 0 && (
              <span className="ml-1 text-zinc-600">
                (Unmapped: {unmappedStopNames.slice(0, 6).join(", ")}
                {unmappedStopNames.length > 6 ? `, +${unmappedStopNames.length - 6} more` : ""})
              </span>
            )}
          </p>
          <KolkataMap
            stops={uniqueMapped}
            orderedStopNames={route.stops}
            routePolylines={
              polylineCoords.length >= 2
                ? [
                    {
                      coords: polylineCoords,
                      color: route.bodyColor,
                      label: `${route.code}: ${route.from} → ${route.to}`,
                    },
                  ]
                : []
            }
            showMetroPins={route.op !== "METRO"}
            heightClass="h-[340px] sm:h-[400px]"
          />
        </section>
      )}

      {/* Full Stop-by-Stop Timeline with Approx Metro Walking Distance */}
      <section className="rounded-2xl border border-[#e5e0d5] bg-white p-5 shadow-xs sm:p-6">
        <h2 className="text-lg font-extrabold text-zinc-900">
          Stop-by-Stop Route ({route.stops.length} stops)
        </h2>
        <p className="text-xs text-zinc-500">
          Tap <strong>Show stop</strong> on any row to display that stop in
          giant text for the conductor.
        </p>

        <ol className="mt-5 space-y-0">
          {enrichedStops.map((entry, idx) => {
            const isFirst = idx === 0;
            const isLast = idx === enrichedStops.length - 1;
            const metro = entry.info?.nearestMetro;
  return (
              <li
                key={`${entry.name}-${idx}`}
                className="relative flex items-start gap-4 pb-5 last:pb-0"
              >
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className="absolute left-[11px] top-6 h-[calc(100%-10px)] w-0.5"
                    style={{ backgroundColor: route.bodyColor }}
                  />
                )}
                <span
                  className={`relative z-10 mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-[10px] font-bold ${
                    isFirst || isLast
                      ? "border-zinc-900 bg-[#facc15] text-zinc-950"
                      : "border-zinc-300 bg-white text-zinc-700"
                  }`}
                >
                  {idx + 1}
                </span>

                <div className="flex flex-1 flex-wrap items-start justify-between gap-2 rounded-xl border border-transparent p-1 -mt-1 hover:border-[#e5e0d5] hover:bg-[#faf8f4]">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <Link
                        href={`/routes?q=${encodeURIComponent(entry.name)}`}
                        className="text-sm font-extrabold text-zinc-900 hover:text-amber-700"
                      >
                        {entry.name}
                      </Link>
                      {entry.info?.bn && (
                        <span className="font-bn text-sm font-semibold text-amber-800">
                          {entry.info.bn}
                        </span>
                      )}
                      <span className="font-mono text-[11px] text-zinc-400">
                        ~{entry.estKmFromStart.toFixed(1)} km
                      </span>
                    </div>

                    {entry.info && entry.info.aliases.length > 0 && (
                      <p className="mt-0.5 text-xs text-zinc-500">
                        Also known as: {entry.info.aliases.slice(0, 3).join(", ")}
                      </p>
                    )}

                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {entry.info && entry.info.routes > 1 && route.op !== "METRO" && (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                          {entry.info.routes} routes stop here
                        </span>
                      )}
                      {route.op === "METRO" && (() => {
                        const ix = getMetroInterchangeAt(entry.name);
                        const rail =
                          METRO_RAIL_CONNECTIONS[entry.name] ||
                          METRO_RAIL_CONNECTIONS[entry.name.split("(")[0].trim()];
                        const otherLines = ix
                          ? ix.lines.filter(
                              (l) => !route.code.toLowerCase().includes(l.toLowerCase())
                            )
                          : [];
  return (
                          <>
                            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-900">
                              <TrainFront className="h-3 w-3 shrink-0" />
                              Metro Station
                            </span>
                            {otherLines.map((l) => {
                              const ref = METRO_LINE_REFS[l];
  return (
                                <Link
                                  key={l}
                                  href={`/route/${ref.slug}`}
                                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs transition hover:opacity-90"
                                  style={{ backgroundColor: ref.colorHex }}
                                  title={ix?.note}
                                >
                                  <ArrowLeftRight className="h-3 w-3" />
                                  Interchange: Change here for {ref.label} →
                                </Link>
                              );
                            })}
                            {rail && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                                Rail link: {rail}
                              </span>
                            )}
                          </>
                        );
                      })()}
                      {route.op !== "METRO" && metro && (
                        <span className="inline-flex flex-wrap items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[10px] font-bold text-sky-900">
                          <TrainFront className="h-3 w-3 shrink-0" />
                          <span>
                            Metro: {metro.station} ({metro.line} Line)
                          </span>
                          {metro.distanceLabel && (
                            <span className="font-mono text-sky-700">
                              • {metro.distanceLabel}
                              {metro.walkMinutes
                                ? ` (~${metro.walkMinutes} min walk)`
                                : ""}
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  {!isFirst && (
                    <button
                      type="button"
                      onClick={() =>
                        setConductorStop({
                          name: entry.name,
                          bn: entry.info?.bn,
                        })
                      }
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-950 hover:bg-[#facc15]"
                    >
                      <MessageSquareText className="h-3 w-3" />
                      Show stop
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <CrowdCheckIn
        routeId={route.slug}
        busNumber={route.code}
        direction="UP"
        stopNames={route.stops}
      />

      {conductorStop && (
        <ConductorCardModal
          open={Boolean(conductorStop)}
          onClose={() => setConductorStop(null)}
          busNumber={route.code}
          destinationName={conductorStop.name}
          destinationBn={conductorStop.bn}
          boardingName={route.from}
          fareEstimate={[route.fareMin, route.fareMax]}
        />
      )}
    </div>
  );
}
