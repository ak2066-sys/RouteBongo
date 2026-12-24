"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  Clock,
  Compass,
  Eye,
  LocateFixed,
  Map as MapIcon,
  MessageSquareText,
  Radio,
  Search,
  Sparkles,
  TrainFront,
} from "lucide-react";
import {
  POPULAR_LANDMARKS,
  buildStopLookup,
  filterRoutesByQuery,
  findMetroInterchangeJourneys,
  findNearestBusStopsForQuery,
  findUnifiedJourneys,
  getOperatingWindow,
  haversineKm,
} from "@/lib/unifiedData";
import { formatRelativeTime } from "@/lib/sightings";
import {
  useKolkataIST,
  useSightings,
  useUnifiedDataset,
} from "@/lib/clientHooks";
import { BusVisualBadge } from "@/components/BusVisualBadge";
import { ConductorCardModal } from "@/components/ConductorCardModal";
import { KolkataMap } from "@/components/KolkataMap";
import type { RoutePolylineSpec } from "@/components/KolkataMapInner";
import { StopAutocomplete } from "@/components/StopAutocomplete";
import type { UnifiedJourneyMatch, UnifiedStop } from "@/types/dataset";

const POPULAR_TRIPS = [
  { from: "Howrah Station", to: "Eden Gardens", label: "Howrah → Eden Gardens" },
  { from: "Howrah Station", to: "Kalighat", label: "Howrah → Kalighat" },
  { from: "Airport Gate 1", to: "Esplanade", label: "Airport → Esplanade" },
  { from: "Howrah Station", to: "College More", label: "Howrah → Sector V" },
  { from: "Sealdah", to: "Gariahat", label: "Sealdah → Gariahat" },
  { from: "Dakshineswar", to: "Kalighat", label: "Dakshineswar → Kalighat" },
];

export function JourneyPlanner() {
  const { dataset, error } = useUnifiedDataset();
  const sightings = useSightings();
  const ist = useKolkataIST();

  const [fromName, setFromName] = useState<string>("");
  const [toName, setToName] = useState<string>("");
  const [busSearch, setBusSearch] = useState("");
  const [originatingOnly, setOriginatingOnly] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [conductorMatch, setConductorMatch] =
    useState<UnifiedJourneyMatch | null>(null);

  const stopLookup = useMemo(
    () => (dataset ? buildStopLookup(dataset) : new Map<string, UnifiedStop>()),
    [dataset]
  );

  const fromStop = useMemo(() => {
    if (!fromName) return null;
    const real = stopLookup.get(fromName.toLowerCase());
    if (real) return real;
    const lm = POPULAR_LANDMARKS.find(
      (l) => l.name.toLowerCase() === fromName.toLowerCase()
    );
    return lm
      ? {
          name: lm.name,
          bn: lm.bn,
          aliases: [],
          routes: 0,
          lat: lm.lat,
          lng: lm.lng,
          nearestMetro: null,
        }
      : null;
  }, [stopLookup, fromName]);
  const toStop = useMemo(() => {
    if (!toName) return null;
    const real = stopLookup.get(toName.toLowerCase());
    if (real) return real;
    const lm = POPULAR_LANDMARKS.find(
      (l) => l.name.toLowerCase() === toName.toLowerCase()
    );
    return lm
      ? {
          name: lm.name,
          bn: lm.bn,
          aliases: [],
          routes: 0,
          lat: lm.lat,
          lng: lm.lng,
          nearestMetro: null,
        }
      : null;
  }, [stopLookup, toName]);

  const fromNearest = useMemo(() => {
    if (!dataset || !fromName || (fromStop && fromStop.routes > 0)) return null;
    return findNearestBusStopsForQuery(dataset, fromName, 2);
  }, [dataset, fromName, fromStop]);

  const toNearest = useMemo(() => {
    if (!dataset || !toName || (toStop && toStop.routes > 0)) return null;
    return findNearestBusStopsForQuery(dataset, toName, 2);
  }, [dataset, toName, toStop]);

  const journeys = useMemo(() => {
    if (!dataset || !fromName || !toName || fromName === toName) return [];
    return findUnifiedJourneys(dataset, fromName, toName, {
      isPeak: ist?.trafficBand === "peak",
      originatingOnly,
      limit: 120,
    });
  }, [dataset, fromName, toName, ist, originatingOnly]);

  const browsedRoutes = useMemo(() => {
    if (!dataset) return [];
    return filterRoutesByQuery(dataset, busSearch).slice(0, 12);
  }, [dataset, busSearch]);

  const mapPolylines = useMemo<RoutePolylineSpec[]>(() => {
    if (!dataset || journeys.length === 0) return [];
    const top = journeys[0];
    const coords: [number, number][] = [];
    for (const sName of top.intermediateStops) {
      const s = stopLookup.get(sName.toLowerCase());
      if (s && typeof s.lat === "number" && typeof s.lng === "number") {
        coords.push([s.lat, s.lng]);
      }
    }
    if (coords.length < 2 && fromStop?.lat && fromStop?.lng && toStop?.lat && toStop?.lng) {
      coords.push([fromStop.lat, fromStop.lng], [toStop.lat, toStop.lng]);
    }
    return coords.length >= 2
      ? [
          {
            coords,
            color: top.route.bodyColor,
            label: `${top.route.code}: ${top.boardStop} → ${top.alightStop}`,
          },
        ]
      : [];
  }, [dataset, journeys, stopLookup, fromStop, toStop]);

  const metroPlans = useMemo(() => {
    if (!dataset || !fromName || !toName) return [];
    return findMetroInterchangeJourneys(dataset, fromName, toName);
  }, [dataset, fromName, toName]);

  const handleSwap = () => {
    const tmp = fromName;
    setFromName(toName);
    setToName(tmp);
  };

  const handleSearchClick = () => {
    setGeoStatus(null);
    const el = document.getElementById("journey-results");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleFindNearest = () => {
    if (!dataset || !navigator.geolocation) {
      setGeoStatus("Location isn't supported in this browser.");
      return;
    }
    setGeoStatus("Checking your GPS location…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        let best: UnifiedStop | null = null;
        let bestDist = Infinity;
        for (const s of dataset.stops) {
          if (typeof s.lat !== "number" || typeof s.lng !== "number") continue;
          const d = haversineKm(pos.coords.latitude, pos.coords.longitude, s.lat, s.lng);
          if (d < bestDist) {
            bestDist = d;
            best = s;
          }
        }
        if (best) {
          if (bestDist > 25) {
            // Do NOT overwrite the user's chosen From stop when outside Kolkata
            setGeoStatus(
              `You appear to be ~${Math.round(bestDist)} km outside Kolkata (closest stop: ${best.name}) — keeping your selected From stop unchanged.`
            );
          } else {
            setFromName(best.name);
            setGeoStatus(
              `Set boarding stop to ${best.name} (${bestDist.toFixed(1)} km away).`
            );
          }
        }
      },
      () => setGeoStatus("Couldn't read location — please pick a stop manually."),
      { timeout: 6000 }
    );
  };

  const getLastSightingLabel = (slug: string) => {
    const hit = sightings.find((s) => s.routeId === slug);
    if (!hit) return null;
    const rel = formatRelativeTime(hit.createdAt);
    return hit.eventType === "waited_20m"
      ? `Delay reported ${rel}`
      : `Seen${hit.stopId ? ` at ${hit.stopId}` : ""} ${rel}`;
  };

  return (
    <div className="space-y-8">
      {/* Hero & Search Panel */}
      <section className="relative rounded-3xl border border-zinc-900/10 bg-zinc-900 p-6 text-white shadow-lg sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#facc15]/15 blur-3xl"
        />

        <div className="relative max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#facc15]/30 bg-[#facc15]/10 px-3 py-1 text-xs font-bold text-[#facc15]">
            <Sparkles className="h-3.5 w-3.5" />
            {dataset ? dataset.meta.totalRoutes.toLocaleString() : "1,330"} verified &amp; local Kolkata routes •{" "}
            {dataset ? dataset.meta.officialWbtcRoutes : 264} Official WBTC directions •{" "}
            {dataset ? dataset.meta.totalStops.toLocaleString() : "1,984"} unique stops
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Take the right Kolkata bus,{" "}
            <span className="text-[#facc15]">stress-free.</span>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-300 sm:text-base">
            Search any stop or alias (case-insensitive) — like{" "}
            <strong className="text-white">Howrah Station → Eden Gardens</strong>,{" "}
            <strong className="text-white">Dharmatala</strong>, or{" "}
            <strong className="text-white">Hudco</strong>. Every matching bus is
            ranked fastest-first with Bengali conductor cards.
          </p>
        </div>

        <div className="relative mt-6 rounded-2xl bg-[#faf8f4] p-4 text-zinc-900 shadow-xl sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-end">
            <StopAutocomplete
              label="From (Boarding Stop)"
              placeholder="e.g. Howrah Station, Airport, Dharmatala…"
              dataset={dataset}
              selectedStop={fromStop}
              onSelect={(s) => setFromName(s?.name ?? "")}
              excludeStopName={toName}
            />

            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap origin and destination stops"
              className="mx-auto inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#d6cfc0] bg-white text-zinc-800 shadow-xs transition hover:border-zinc-900 hover:bg-[#facc15] md:mb-1"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>

            <StopAutocomplete
              label="To (Destination Stop)"
              placeholder="e.g. Eden Gardens, Esplanade, Sector V…"
              dataset={dataset}
              selectedStop={toStop}
              onSelect={(s) => setToName(s?.name ?? "")}
              excludeStopName={fromName}
            />

            <button
              type="button"
              onClick={handleSearchClick}
              disabled={!fromName || !toName}
              className="inline-flex h-[46px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-5 text-sm font-extrabold text-[#facc15] shadow-xs transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Search className="h-4 w-4" />
              Search Buses
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                Popular:
              </span>
              {POPULAR_TRIPS.map((trip) => (
                <button
                  key={`${trip.from}-${trip.to}`}
                  type="button"
                  onClick={() => {
                    setGeoStatus(null);
                    setFromName(trip.from);
                    setToName(trip.to);
                  }}
                  className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                    fromName === trip.from && toName === trip.to
                      ? "border-zinc-900 bg-zinc-900 text-[#facc15]"
                      : "border-[#d6cfc0] bg-white text-zinc-700 hover:border-amber-500 hover:bg-amber-50"
                  }`}
                >
                  {trip.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleFindNearest}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#d6cfc0] bg-white px-3 py-1 text-[11px] font-bold text-zinc-700 transition hover:border-amber-500 hover:bg-amber-50"
              title="Only fills From stop when you are inside Kolkata"
            >
              <LocateFixed className="h-3.5 w-3.5 text-amber-700" />
              Use my GPS
            </button>
          </div>

          {geoStatus && (
            <p className="mt-2 text-xs font-medium text-amber-800">{geoStatus}</p>
          )}
          {error && (
            <p className="mt-2 text-xs font-semibold text-rose-700">{error}</p>
          )}
        </div>
      </section>

      {/* Interactive Map */}
      <section className="rounded-3xl border border-[#e5e0d5] bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-[#facc15]">
              <MapIcon className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-zinc-900">
                Interactive Kolkata Bus &amp; Metro Map
              </h2>
              <p className="text-xs text-zinc-500">
                Showing {dataset?.meta.mappedStops ?? 416} mapped stops + all{" "}
                {dataset?.metroStations.length ?? 50} Metro stations. Click any
                stop pin to set <strong>From (A)</strong> or{" "}
                <strong>To (B)</strong>.
              </p>
            </div>
          </div>
          <Link
            href="/routes"
            className="rounded-full bg-zinc-900 px-3 py-1.5 text-xs font-bold text-[#facc15] hover:bg-zinc-800"
          >
            Browse all {dataset ? dataset.meta.totalRoutes.toLocaleString() : "1,351"} routes →
          </Link>
        </div>

        <KolkataMap
          stops={dataset?.stops ?? []}
          metroStations={dataset?.metroStations ?? []}
          fromStopName={fromName}
          toStopName={toName}
          routePolylines={mapPolylines}
          showMetroPins
          onSelectFrom={(s) => setFromName(s.name)}
          onSelectTo={(s) => setToName(s.name)}
          heightClass="h-[340px] sm:h-[420px]"
        />

        <div className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[11px] font-semibold text-zinc-600">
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
      </section>

      {/* Late-night safety banner */}
      {ist?.isLateNightWarning && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-rose-950">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <p className="text-sm font-bold">
              Late-night notice ({ist.timeLabel} IST)
            </p>
            <p className="text-xs leading-relaxed text-rose-900">
              Many private buses stop running after ~9:00 PM. Double-check
              sightings or consider a cab via{" "}
              <a
                href="https://www.yatrisathi.in/open"
                target="_blank"
                rel="noreferrer"
                className="font-bold underline"
              >
                Yatri Sathi
              </a>{" "}
              or Metro where operating.
            </p>
          </div>
        </div>
      )}

      {/* Results Section — only shown once the user selects both stops */}
      {fromName && toName && (
      <section
        id="journey-results"
        aria-live="polite"
        className="scroll-mt-20 space-y-4"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-zinc-900">
              {fromName && toName
                ? `${fromName} → ${toName}`
                : "Select both stops to view buses"}
            </h2>
            {fromName && toName && (
              <p className="text-xs text-zinc-500">
                All matching buses &amp; Metro lines ranked in{" "}
                <strong>ascending order of estimated travel time</strong> (
                {ist?.trafficLabel ?? "IST"}).
              </p>
            )}
          </div>

          {fromName && toName && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                Sorted: Fastest first (↑ time)
              </span>
              <button
                type="button"
                onClick={() => setOriginatingOnly((v) => !v)}
                className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                  originatingOnly
                    ? "border-zinc-900 bg-zinc-900 text-[#facc15]"
                    : "border-[#d6cfc0] bg-white text-zinc-700 hover:border-amber-400 hover:bg-amber-50"
                }`}
              >
                {originatingOnly
                  ? `✓ Starting at ${fromName}`
                  : `Only buses starting at ${fromName}`}
              </button>
              <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-bold text-zinc-700">
                {journeys.length} route{journeys.length === 1 ? "" : "s"}
              </span>
            </div>
          )}
        </div>

        {/* Nearest Bus Stop Notice when From/To is a landmark with no direct bus stop */}
        {(fromNearest || toNearest) && (
          <div className="space-y-2">
            {[
              { info: fromNearest, role: "from" as const },
              { info: toNearest, role: "to" as const },
            ]
              .filter(
                (x): x is { info: NonNullable<typeof x.info>; role: "from" | "to" } =>
                  Boolean(x.info && x.info.nearest.length > 0)
              )
              .map(({ info, role }) => (
                <div
                  key={`${role}-${info.referenceName}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950"
                >
                  <div>
                    <strong>No direct bus stop at {info.referenceName}.</strong>{" "}
                    Nearest bus stop:{" "}
                    <strong>{info.nearest[0].stop.name}</strong> (
                    <span className="font-mono font-bold">
                      {info.nearest[0].distanceLabel}
                    </span>
                    , ~{info.nearest[0].walkMinutes} min walk •{" "}
                    {info.nearest[0].busCount} routes).
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {info.nearest.map((opt) => (
                      <button
                        key={opt.stop.name}
                        type="button"
                        onClick={() => {
                          if (role === "from") setFromName(opt.stop.name);
                          else setToName(opt.stop.name);
                        }}
                        className="rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-bold text-[#facc15] hover:bg-zinc-800"
                      >
                        Use {opt.stop.name} ({opt.distanceLabel})
                      </button>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        )}

        {/* Metro Direct & Interchange Journey Card */}
        {metroPlans.length > 0 && (
          <div className="space-y-3">
            {metroPlans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-2xl border border-indigo-200 bg-indigo-50/75 p-4 text-indigo-950 shadow-xs sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-700 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                        <TrainFront className="h-3 w-3" />
                        {plan.transferStations.length === 0
                          ? "Direct Metro Route"
                          : `Metro • ${plan.transferStations.length} Interchange${plan.transferStations.length > 1 ? "s" : ""}`}
                      </span>
                      {plan.legs.map((leg, i) => (
                        <span key={`${leg.lineRef.line}-${i}`} className="inline-flex items-center gap-1">
                          {i > 0 && (
                            <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-extrabold text-indigo-900">
                              Change at {plan.transferStations[i - 1]}
                            </span>
                          )}
                          <Link
                            href={`/route/${leg.lineRef.slug}`}
                            className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white hover:opacity-90"
                            style={{ backgroundColor: leg.lineRef.colorHex }}
                          >
                            {leg.lineRef.label}
                          </Link>
                        </span>
                      ))}
                    </div>

                    <p className="text-sm font-bold leading-snug text-zinc-900">
                      {plan.instruction}
                    </p>

                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-indigo-900">
                      {plan.legs.map((leg, i) => (
                        <span key={`det-${leg.lineRef.line}-${i}`}>
                          <strong>{leg.lineRef.label}:</strong>{" "}
                          {leg.fromStation} → {leg.toStation} ({leg.stopsCount}{" "}
                          stop{leg.stopsCount === 1 ? "" : "s"})
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    <div className="font-mono text-lg font-extrabold text-indigo-950">
                      {plan.estMinutes[0]}–{plan.estMinutes[1]} min
                    </div>
                    <p className="text-[11px] font-semibold text-indigo-800">
                      {plan.totalStops} stations • Est. ₹{plan.estFareInr[0]}–₹
                      {plan.estFareInr[1]}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!dataset ? (
          <div className="rounded-2xl border border-[#e5e0d5] bg-white p-8 text-center text-sm font-semibold text-zinc-500">
            Loading official WBTC &amp; local Kolkata routes…
          </div>
        ) : journeys.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d6cfc0] bg-white p-8 text-center">
            <Compass className="mx-auto h-8 w-8 text-amber-600" />
            <p className="mt-2 text-sm font-bold text-zinc-900">
              No direct route found between {fromName || "origin"} and{" "}
              {toName || "destination"}
              {originatingOnly ? " originating here." : "."}
            </p>
            <p className="mt-1 text-xs text-zinc-600">
              {originatingOnly
                ? "Turn off the 'Only buses starting at…' filter to include buses passing through."
                : "Try searching via major hubs like Esplanade, Sealdah, Ultadanga, or Ruby."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {journeys.slice(0, 40).map((m, idx) => {
              const isPeak = ist?.trafficBand === "peak";
              const dispMin = isPeak ? m.estMinutesPeak : m.estMinutesOffPeak;
              const ops = getOperatingWindow(m.route.op);
              const sighting = getLastSightingLabel(m.route.slug);

              return (
                <article
                  key={`${m.route.slug}-${idx}`}
                  className="group relative cursor-pointer overflow-hidden rounded-2xl border border-[#e5e0d5] bg-white shadow-xs transition hover:border-amber-400 hover:shadow-md focus-within:border-zinc-900 focus-within:ring-2 focus-within:ring-[#facc15]/60"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <BusVisualBadge
                        busNumber={m.route.code}
                        bodyColorHex={m.route.bodyColor}
                        stripeColorHex={m.route.stripeColor}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              m.route.source === "official_wbtc"
                                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                                : m.route.source === "metro"
                                ? "border-indigo-200 bg-indigo-50 text-indigo-900"
                                : m.route.kind === "government"
                                ? "border-blue-200 bg-blue-50 text-blue-900"
                                : m.route.op === "MINIBUS"
                                ? "border-teal-200 bg-teal-50 text-teal-900"
                                : "border-amber-200 bg-amber-50 text-amber-900"
                            }`}
                          >
                            {m.route.source === "official_wbtc"
                              ? "Official WBTC (Govt) ✓"
                              : m.route.source === "metro"
                              ? "Kolkata Metro"
                              : m.route.kind === "government"
                              ? "Govt Bus (Community)"
                              : m.route.op === "MINIBUS"
                              ? "Private Minibus"
                              : "Private Bus"}
                          </span>
                          {m.route.op === "AC_VOLVO" && (
                            <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-900">
                              AC
                            </span>
                          )}
                          {m.originatesAtFrom && (
                            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                              Starts at {m.boardStop}
                            </span>
                          )}
                          <span className="text-[11px] font-medium text-zinc-500">
                            {m.stopCount} stop{m.stopCount === 1 ? "" : "s"} • ~
                            {m.estDistanceKm} km • Est. ₹{m.estFareInr[0]}–₹
                            {m.estFareInr[1]}
                          </span>
                        </div>

                        <p className="mt-1.5 text-sm font-bold text-zinc-900">
                          {m.intermediateStops.slice(0, 8).join(" → ")}
                          {m.intermediateStops.length > 8
                            ? ` … → ${m.alightStop}`
                            : ""}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          Full route: {m.route.from} → {m.route.to} •{" "}
                          {ops.freqLabel} ({ops.windowLabel})
                        </p>
                        {m.nearbyWalkNote && (
                          <p className="mt-1 text-xs font-semibold text-sky-800">
                            Alight at {m.alightStop} — {m.nearbyWalkNote}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="text-left sm:text-right">
                      <div className="inline-flex items-center gap-1 font-mono text-lg font-extrabold text-zinc-900">
                        <Clock className="h-3.5 w-3.5 text-amber-600" />
                        {dispMin[0]}–{dispMin[1]} min
                      </div>
                      <p className="text-[11px] text-zinc-500">
                        {isPeak
                          ? `off-peak ${m.estMinutesOffPeak[0]}–${m.estMinutesOffPeak[1]}m`
                          : `peak ${m.estMinutesPeak[0]}–${m.estMinutesPeak[1]}m`}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f0ece3] bg-[#faf8f4] px-4 py-2.5 text-[11px] sm:px-5">
                    <div className="flex flex-wrap items-center gap-2 text-zinc-600">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3 w-3 text-amber-700" />
                        {m.route.visualCue}
                      </span>
                      {sighting && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800">
                          <Radio className="h-3 w-3" />
                          {sighting}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConductorMatch(m);
                        }}
                        className="relative z-10 inline-flex items-center gap-1 rounded-lg bg-[#facc15] px-2.5 py-1.5 text-xs font-extrabold text-zinc-950 transition hover:bg-amber-400"
                      >
                        <MessageSquareText className="h-3.5 w-3.5" />
                        Show Conductor
                      </button>
                      <Link
                        href={`/route/${encodeURIComponent(m.route.slug)}`}
                        aria-label={`View full route details for ${m.route.code}: ${m.route.from} to ${m.route.to}`}
                        className="after:absolute after:inset-0 after:content-[''] focus:outline-none"
                      />
                    </div>
                  </div>
                </article>
              );
            })}
            {journeys.length > 40 && (
              <p className="text-center text-xs font-medium text-zinc-500">
                Showing fastest 40 of {journeys.length} matching routes. Turn on{" "}
                <strong>Only buses starting at {fromName}</strong> to narrow
                further.
              </p>
            )}
          </div>
        )}
      </section>
      )}

      {/* Quick Route Lookup */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-zinc-900">
              Quick Route Lookup (All {dataset ? dataset.meta.totalRoutes.toLocaleString() : "1,351"} Routes)
            </h2>
            <p className="text-xs text-zinc-500">
              Search a stop or bus number — shows only buses passing through that
              location.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={busSearch}
              onChange={(e) => setBusSearch(e.target.value)}
              placeholder="e.g. Eden Gardens, S-12, ac12…"
              className="w-full rounded-xl border border-[#d6cfc0] bg-white py-2 pl-9 pr-3 text-sm focus:border-zinc-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {browsedRoutes.map(({ route }) => {
            return (
              <Link
                key={route.slug}
                href={`/route/${encodeURIComponent(route.slug)}`}
                className="group rounded-2xl border border-[#e5e0d5] bg-white p-4 shadow-xs transition hover:border-amber-400 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <BusVisualBadge
                    busNumber={route.code}
                    bodyColorHex={route.bodyColor}
                    stripeColorHex={route.stripeColor}
                    size="sm"
                  />
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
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
                      ? "Official WBTC ✓"
                      : route.source === "metro"
                      ? "Metro"
                      : route.kind === "government"
                      ? "Govt"
                      : route.op === "MINIBUS"
                      ? "Minibus"
                      : "Private"}
                  </span>
                </div>
                <p className="mt-2.5 text-sm font-bold text-zinc-900 group-hover:text-amber-800">
                  {route.from} → {route.to}
                </p>
                {route.boardTextBn && (
                  <p className="font-bn mt-0.5 text-xs text-amber-800">
                    {route.boardTextBn}
                  </p>
                )}
                <p className="mt-1 line-clamp-1 text-xs text-zinc-500">
                  {route.stopCount} stops • ~{route.estKm} km • ₹{route.fareMin}–₹
                  {route.fareMax}
                </p>
              </Link>
            );
          })}
        </div>

        <div className="text-center">
          <Link
            href={
              busSearch.trim()
                ? `/routes?q=${encodeURIComponent(busSearch.trim())}`
                : "/routes"
            }
            className="inline-flex items-center rounded-xl bg-zinc-900 px-5 py-2.5 text-xs font-bold text-[#facc15] hover:bg-zinc-800"
          >
            View All {dataset ? dataset.meta.totalRoutes.toLocaleString() : "1,351"} Routes →
          </Link>
        </div>
      </section>

      {conductorMatch && (
        <ConductorCardModal
          open={Boolean(conductorMatch)}
          onClose={() => setConductorMatch(null)}
          busNumber={conductorMatch.route.code}
          destinationName={conductorMatch.alightStop}
          destinationBn={
            stopLookup.get(conductorMatch.alightStop.toLowerCase())?.bn
          }
          boardingName={conductorMatch.boardStop}
          fareEstimate={conductorMatch.estFareInr}
        />
      )}
    </div>
  );
}
