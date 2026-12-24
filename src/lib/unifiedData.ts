import type {
  UnifiedDataset,
  UnifiedJourneyMatch,
  UnifiedOperator,
  UnifiedRoute,
  UnifiedStop,
} from "@/types/dataset";
import {
  includesCaseInsensitive,
  normalizeCompact,
  normalizeText,
} from "@/lib/search";

export const OPERATOR_LABELS: Record<
  UnifiedOperator,
  { label: string; shortLabel: string; className: string }
> = {
  WBTC: {
    label: "Government (WBTC)",
    shortLabel: "Govt",
    className: "bg-blue-50 text-blue-800 border-blue-200",
  },
  AC_VOLVO: {
    label: "AC / Volvo Bus",
    shortLabel: "AC Bus",
    className: "bg-sky-50 text-sky-900 border-sky-200",
  },
  PRIVATE: {
    label: "Private Bus",
    shortLabel: "Private",
    className: "bg-amber-50 text-amber-900 border-amber-200",
  },
  MINIBUS: {
    label: "Minibus",
    shortLabel: "Minibus",
    className: "bg-teal-50 text-teal-900 border-teal-200",
  },
  METRO: {
    label: "Kolkata Metro",
    shortLabel: "Metro",
    className: "bg-indigo-50 text-indigo-900 border-indigo-200",
  },
};

let datasetPromise: Promise<UnifiedDataset> | null = null;
let cachedDataset: UnifiedDataset | null = null;

export function getCachedDataset(): UnifiedDataset | null {
  return cachedDataset;
}

const DATA_VERSION = "2026-12-24-v7";

export function loadUnifiedDataset(): Promise<UnifiedDataset> {
  if (!datasetPromise) {
    datasetPromise = fetch(`/data/routebongo-data.json?v=${DATA_VERSION}`, {
      cache: "no-store",
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<UnifiedDataset>;
      })
      .then((d) => {
        cachedDataset = d;
        return d;
      })
      .catch((err) => {
        datasetPromise = null;
        throw err;
      });
  }
  return datasetPromise;
}

export function buildStopLookup(
  dataset: UnifiedDataset
): Map<string, UnifiedStop> {
  const map = new Map<string, UnifiedStop>();
  for (const s of dataset.stops) {
    map.set(normalizeText(s.name), s);
  }
  return map;
}

export interface ISTContext {
  timeLabel: string;
  hour: number;
  minute: number;
  minutesSinceMidnight: number;
  isWeekend: boolean;
  trafficBand: "peak" | "offPeak" | "lateNight";
  trafficLabel: string;
  isLateNightWarning: boolean;
}

export function getKolkataISTContext(now: Date = new Date()): ISTContext {
  const formatter = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    weekday: "short",
    hour12: false,
  });
  const parts = formatter.formatToParts(now);
  const hourRaw = Number(parts.find((p) => p.type === "hour")?.value ?? "12");
  const hour = hourRaw === 24 ? 0 : hourRaw;
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Mon";
  const isWeekend = weekday === "Sat" || weekday === "Sun";
  const mins = hour * 60 + minute;

  const isMorningPeak = !isWeekend && mins >= 8 * 60 && mins <= 11 * 60;
  const isEveningPeak = mins >= 17 * 60 && mins <= 20 * 60 + 30;
  const isLateNight = mins >= 21 * 60 + 15 || mins < 5 * 60 + 30;

  let trafficBand: ISTContext["trafficBand"] = "offPeak";
  let trafficLabel = "Normal traffic";
  if (isLateNight) {
    trafficBand = "lateNight";
    trafficLabel = "Late night • Low buses";
  } else if (isMorningPeak || isEveningPeak) {
    trafficBand = "peak";
    trafficLabel = "Peak office traffic";
  }

  const timeLabel = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(now);

  return {
    timeLabel,
    hour,
    minute,
    minutesSinceMidnight: mins,
    isWeekend,
    trafficBand,
    trafficLabel,
    isLateNightWarning: isLateNight,
  };
}

export function estimateDuration(
  distanceKm: number,
  isMetro = false
): { peak: [number, number]; offPeak: [number, number] } {
  const safeDist = Math.max(distanceKm, 1.2);
  const round5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);
  if (isMetro) {
    return {
      peak: [
        Math.max(4, Math.round((safeDist / 34) * 60 + 2)),
        round5((safeDist / 26) * 60 + 4),
      ],
      offPeak: [
        Math.max(4, Math.round((safeDist / 36) * 60 + 2)),
        round5((safeDist / 28) * 60 + 3),
      ],
    };
  }
  return {
    peak: [
      Math.max(7, Math.round((safeDist / 14) * 60 + 3)),
      round5((safeDist / 9) * 60 + 5),
    ],
    offPeak: [
      Math.max(5, Math.round((safeDist / 21) * 60 + 2)),
      round5((safeDist / 15) * 60 + 4),
    ],
  };
}

export function estimateSegmentFare(
  route: UnifiedRoute,
  stopCount: number
): [number, number] {
  const ratio = Math.min(1, Math.max(0.2, stopCount / Math.max(route.stopCount - 1, 1)));
  const raw = route.fareMin + (route.fareMax - route.fareMin) * ratio;
  const min = Math.max(route.fareMin, Math.round((raw - 5) / 5) * 5);
  const max = Math.min(route.fareMax, Math.max(min, Math.round((raw + 5) / 5) * 5));
  return [min, max];
}

export function getOperatingWindow(op: UnifiedOperator): {
  windowLabel: string;
  freqLabel: string;
} {
  switch (op) {
    case "METRO":
      return { windowLabel: "~7:00 AM – 9:40 PM", freqLabel: "Every 6–12 min" };
    case "AC_VOLVO":
      return { windowLabel: "~6:30 AM – 9:15 PM", freqLabel: "Every 15–30 min" };
    case "WBTC":
      return { windowLabel: "~5:45 AM – 9:45 PM", freqLabel: "Every 10–22 min" };
    case "MINIBUS":
      return { windowLabel: "~6:00 AM – 8:45 PM", freqLabel: "Every 12–25 min" };
    default:
      return { windowLabel: "~5:45 AM – 9:15 PM", freqLabel: "Every 8–20 min" };
  }
}

export function searchUnifiedStops(
  dataset: UnifiedDataset,
  query: string,
  limit = 12
): UnifiedStop[] {
  const q = normalizeText(query);
  const qCompact = normalizeCompact(query);

  if (!q) {
    return dataset.stops.slice(0, limit);
  }

  const scored: { stop: UnifiedStop; score: number }[] = [];
  for (const stop of dataset.stops) {
    const nameLower = normalizeText(stop.name);
    const nameCompact = normalizeCompact(stop.name);
    let score = 0;

    if (nameLower === q || nameCompact === qCompact) score = 200;
    else if (stop.aliases.some((a) => normalizeText(a) === q)) score = 180;
    else if (nameLower.startsWith(q) || nameCompact.startsWith(qCompact)) score = 140;
    else if (stop.bn && stop.bn.includes(query.trim())) score = 160;
    else if (includesCaseInsensitive(stop.name, q)) score = 100;
    else if (stop.aliases.some((a) => includesCaseInsensitive(a, q))) score = 90;
    else if (
      stop.nearestMetro &&
      includesCaseInsensitive(stop.nearestMetro.station, q)
    )
      score = 60;

    if (score > 0) {
      // Slightly boost major hubs and mapped stops on ties
      score += Math.min(25, stop.routes / 30) + (stop.lat !== null ? 8 : 0);
      scored.push({ stop, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.stop);
}

const LANDMARK_NEARBY: Record<
  string,
  { match: string; walkNote: string; walkMin: number }[]
> = {
  "eden gardens": [
    { match: "Eden Gardens", walkNote: "", walkMin: 0 },
    { match: "Babughat", walkNote: "~250 m (3 min walk) to Eden Gardens", walkMin: 3 },
    { match: "High Court", walkNote: "~400 m (5 min walk) to Eden Gardens", walkMin: 5 },
    { match: "Akashvani", walkNote: "~150 m (2 min walk) to Eden Gardens", walkMin: 2 },
    { match: "Esplanade", walkNote: "~750 m (9 min walk) past Akashvani Bhawan", walkMin: 9 },
  ],
  babughat: [
    { match: "Babughat", walkNote: "", walkMin: 0 },
    { match: "Eden Gardens", walkNote: "~250 m (3 min walk) to Babughat", walkMin: 3 },
  ],
  "howrah station": [
    { match: "Howrah", walkNote: "", walkMin: 0 },
  ],
  "bbd bag": [
    { match: "Mahakaran", walkNote: "", walkMin: 0 },
  ],
  "salt lake sector v": [
    { match: "Sector V", walkNote: "", walkMin: 0 },
  ],
  "airport gate 1": [
    { match: "Jai Hind (Airport)", walkNote: "", walkMin: 0 },
  ],
  "mg road": [
    { match: "Mahatma Gandhi Road", walkNote: "", walkMin: 0 },
  ],
  "tollygunge metro": [
    { match: "Mahanayak Uttam Kumar (Tollygunge)", walkNote: "", walkMin: 0 },
  ],
  hazra: [
    { match: "Jatin Das Park", walkNote: "", walkMin: 0 },
  ],
};

function expandStopTerms(
  dataset: UnifiedDataset,
  stopName: string
): { term: string; exact: boolean; walkNote?: string; walkMin: number }[] {
  const base = stopName.split("(")[0].trim();
  const baseLower = normalizeText(base);
  const items: { term: string; exact: boolean; walkNote?: string; walkMin: number }[] = [
    { term: base, exact: true, walkMin: 0 },
  ];

  const nearby = LANDMARK_NEARBY[baseLower];
  if (nearby) {
    for (const n of nearby) {
      items.push({
        term: n.match,
        exact: n.walkMin === 0,
        walkNote: n.walkNote || undefined,
        walkMin: n.walkMin,
      });
    }
  }

  // Expand aliases from dataset.aliases
  for (const [alias, canonical] of Object.entries(dataset.aliases)) {
    if (
      includesCaseInsensitive(alias, base) ||
      includesCaseInsensitive(base, alias)
    ) {
      items.push({ term: canonical, exact: true, walkMin: 0 });
    }
    if (normalizeText(canonical) === baseLower) {
      items.push({ term: alias, exact: true, walkMin: 0 });
    }
  }

  const seen = new Map<
    string,
    { term: string; exact: boolean; walkNote?: string; walkMin: number }
  >();
  for (const item of items) {
    const k = normalizeText(item.term);
    const existing = seen.get(k);
    if (!existing) {
      seen.set(k, item);
    } else if (!existing.walkNote && item.walkNote) {
      seen.set(k, { ...existing, walkNote: item.walkNote, walkMin: item.walkMin });
    }
  }
  return Array.from(seen.values());
}

export function findUnifiedJourneys(
  dataset: UnifiedDataset,
  fromStopName: string,
  toStopName: string,
  options?: { isPeak?: boolean; originatingOnly?: boolean; limit?: number }
): UnifiedJourneyMatch[] {
  const fromTerms = expandStopTerms(dataset, fromStopName);
  const toTerms = expandStopTerms(dataset, toStopName);
  const isPeak = options?.isPeak ?? true;
  const limit = options?.limit ?? 120;

  const matches: UnifiedJourneyMatch[] = [];
  const seen = new Set<string>();

  for (const route of dataset.routes) {
    let fromIdx = -1;
    for (let i = 0; i < route.stops.length; i++) {
      if (fromTerms.some((t) => includesCaseInsensitive(route.stops[i], t.term))) {
        fromIdx = i;
        break;
      }
    }
    if (fromIdx === -1) continue;
    if (options?.originatingOnly && fromIdx !== 0) continue;

    let bestToIdx = -1;
    let bestExact = false;
    let bestWalkNote: string | undefined;
    let bestWalkMin = 0;
    let bestRank = 9999;

    for (let i = fromIdx + 1; i < route.stops.length; i++) {
      for (const termObj of toTerms) {
        if (includesCaseInsensitive(route.stops[i], termObj.term)) {
          const rank =
            (termObj.exact ? 0 : 100) + termObj.walkMin * 5 + (i - fromIdx);
          if (rank < bestRank) {
            bestRank = rank;
            bestToIdx = i;
            bestExact = termObj.exact;
            bestWalkNote = termObj.walkNote;
            bestWalkMin = termObj.walkMin;
          }
        }
      }
    }

    if (bestToIdx === -1) continue;

    const dedupKey = `${route.code}|${route.op}|${route.stops[0]}|${route.stops[bestToIdx]}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);

    const stopCount = bestToIdx - fromIdx;
    const estDistanceKm = Number(Math.max(1.2, stopCount * 0.85).toFixed(1));
    const dur = estimateDuration(estDistanceKm, route.op === "METRO");
    const estFareInr = estimateSegmentFare(route, stopCount);
    const sortMinutes =
      (isPeak ? dur.peak[0] : dur.offPeak[0]) + bestWalkMin;

    matches.push({
      route,
      boardStop: route.stops[fromIdx],
      alightStop: route.stops[bestToIdx],
      intermediateStops: route.stops.slice(fromIdx, bestToIdx + 1),
      stopCount,
      originatesAtFrom: fromIdx === 0,
      isExactDest: bestExact,
      nearbyWalkNote: bestWalkNote,
      estMinutesPeak: dur.peak,
      estMinutesOffPeak: dur.offPeak,
      estDistanceKm,
      estFareInr,
      sortMinutes,
    });
  }

  matches.sort((a, b) => {
    if (a.sortMinutes !== b.sortMinutes) return a.sortMinutes - b.sortMinutes;
    if (a.originatesAtFrom !== b.originatesAtFrom) {
      return a.originatesAtFrom ? -1 : 1;
    }
    if (a.isExactDest !== b.isExactDest) return a.isExactDest ? -1 : 1;
    if (a.stopCount !== b.stopCount) return a.stopCount - b.stopCount;
    return a.route.code.localeCompare(b.route.code, undefined, { numeric: true });
  });

  return matches.slice(0, limit);
}

/**
 * Finds routes passing through a stop (or matching route code), strictly
 * returning ONLY cards whose actual stop list or code matches the query.
 */
export function filterRoutesByQuery(
  dataset: UnifiedDataset,
  query: string,
  opFilter: "ALL" | UnifiedOperator = "ALL"
): { route: UnifiedRoute; matchedStops: string[] }[] {
  const q = query.trim();
  const aliasResolved = q
    ? Object.entries(dataset.aliases)
        .filter(
          ([alias, canon]) =>
            includesCaseInsensitive(alias, q) ||
            includesCaseInsensitive(canon, q)
        )
        .flatMap(([a, c]) => [a, c])
    : [];

  const results: { route: UnifiedRoute; matchedStops: string[] }[] = [];
  for (const route of dataset.routes) {
    if (opFilter !== "ALL" && route.op !== opFilter) continue;
    if (!q) {
      results.push({ route, matchedStops: [] });
      continue;
    }

    const matchedStops = route.stops.filter(
      (s) =>
        includesCaseInsensitive(s, q) ||
        aliasResolved.some((a) => includesCaseInsensitive(s, a))
    );

    if (matchedStops.length > 0 || includesCaseInsensitive(route.code, q)) {
      results.push({ route, matchedStops: Array.from(new Set(matchedStops)) });
    }
  }
  return results;
}

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// =========================================================================
// Nearest Bus Stop Fallback for Landmarks & Stops Without Direct Bus Routes
// =========================================================================

export interface LandmarkLocation {
  name: string;
  bn: string;
  aliases: string[];
  lat: number;
  lng: number;
}

export const POPULAR_LANDMARKS: LandmarkLocation[] = [
  {
    name: "Eden Gardens",
    bn: "ইডেন গার্ডেনস",
    aliases: ["eden", "eden garden", "eden gardens stadium", "netaji indoor stadium", "akashvani bhawan", "high court"],
    lat: 22.5646,
    lng: 88.3433,
  },
  {
    name: "Victoria Memorial",
    bn: "ভিক্টোরিয়া মেমোরিয়াল",
    aliases: ["victoria", "victoria hall", "queens way"],
    lat: 22.5448,
    lng: 88.3426,
  },
  {
    name: "Indian Museum",
    bn: "ভারতীয় জাদুঘর",
    aliases: ["museum", "jadu ghar", "jadughar"],
    lat: 22.5579,
    lng: 88.3511,
  },
  {
    name: "New Market",
    bn: "নিউ মার্কেট",
    aliases: ["hogg market", "ss hogg market", "lindsay street"],
    lat: 22.5602,
    lng: 88.3526,
  },
  {
    name: "Howrah Bridge",
    bn: "হাওড়া ব্রিজ",
    aliases: ["rabindra setu"],
    lat: 22.5851,
    lng: 88.3468,
  },
  {
    name: "Birla Planetarium",
    bn: "বিড়লা তারামণ্ডল",
    aliases: ["mp birla planetarium", "taramandal"],
    lat: 22.5453,
    lng: 88.3474,
  },
  {
    name: "St. Paul's Cathedral",
    bn: "সেন্ট পলস ক্যাথেড্রাল",
    aliases: ["st pauls", "cathedral"],
    lat: 22.5442,
    lng: 88.3468,
  },
  {
    name: "Nandan",
    bn: "নন্দন",
    aliases: ["nandan cinema", "rabindra okakura"],
    lat: 22.5419,
    lng: 88.3464,
  },
  {
    name: "Kalighat Temple",
    bn: "কালীঘাট মন্দির",
    aliases: ["kalighat mandir", "kalighat kali temple"],
    lat: 22.5202,
    lng: 88.3422,
  },
  {
    name: "Dakshineswar Temple",
    bn: "দক্ষিণেশ্বর মন্দির",
    aliases: ["dakshineswar kali temple", "dakshineswar mandir"],
    lat: 22.6551,
    lng: 88.3578,
  },
  {
    name: "Writers' Building",
    bn: "রাইটার্স বিল্ডিং",
    aliases: ["writers", "mahakaran building"],
    lat: 22.5731,
    lng: 88.3484,
  },
  {
    name: "Quest Mall",
    bn: "কোয়েস্ট মল",
    aliases: ["quest"],
    lat: 22.5393,
    lng: 88.3657,
  },
  {
    name: "South City Mall",
    bn: "সাউথ সিটি মল",
    aliases: ["south city mall"],
    lat: 22.5015,
    lng: 88.3612,
  },
  {
    name: "Acropolis Mall",
    bn: "অ্যাক্রোপলিস মল",
    aliases: ["acropolis"],
    lat: 22.515,
    lng: 88.3935,
  },
  {
    name: "Mother's Wax Museum",
    bn: "মাদার্স ওয়াক্স মিউজিয়াম",
    aliases: ["wax museum"],
    lat: 22.6134,
    lng: 88.4671,
  },
  {
    name: "Biswa Bangla Gate",
    bn: "বিশ্ব বাংলা গেট",
    aliases: ["kolkata gate", "hanging restaurant"],
    lat: 22.5809,
    lng: 88.4744,
  },
  {
    name: "Prinsep Ghat",
    bn: "প্রিন্সেপ ঘাট",
    aliases: ["princep ghat"],
    lat: 22.5568,
    lng: 88.3318,
  },
  {
    name: "Park Street Cemetery",
    bn: "পার্ক স্ট্রিট কবরস্থান",
    aliases: ["south park street cemetery"],
    lat: 22.5484,
    lng: 88.3602,
  },
  {
    name: "Marble Palace",
    bn: "মার্বেল প্যালেস",
    aliases: ["marble palace mansion"],
    lat: 22.5824,
    lng: 88.3603,
  },
  {
    name: "College Street Coffee House",
    bn: "কফি হাউস",
    aliases: ["coffee house", "indian coffee house", "presidency university"],
    lat: 22.5764,
    lng: 88.3627,
  },
];

export interface NearestBusStopOption {
  stop: UnifiedStop;
  busCount: number;
  distanceMeters: number;
  distanceLabel: string;
  walkMinutes: number;
}

export interface NearestBusStopResult {
  referenceName: string;
  referenceBn?: string;
  isLandmark: boolean;
  nearest: NearestBusStopOption[];
}

export function findNearestBusStopsForQuery(
  dataset: UnifiedDataset,
  query: string,
  limit = 3
): NearestBusStopResult | null {
  const q = normalizeText(query);
  if (!q || q.length < 2) return null;

  // 1. Try matching a landmark first (e.g., "Eden Gardens", "Victoria Memorial")
  let refLat: number | null = null;
  let refLng: number | null = null;
  let referenceName = "";
  let referenceBn: string | undefined;
  let isLandmark = false;

  const landmark = POPULAR_LANDMARKS.find(
    (lm) =>
      includesCaseInsensitive(lm.name, q) ||
      lm.bn.includes(query.trim()) ||
      lm.aliases.some((a) => includesCaseInsensitive(a, q))
  );
  if (landmark) {
    refLat = landmark.lat;
    refLng = landmark.lng;
    referenceName = landmark.name;
    referenceBn = landmark.bn;
    isLandmark = true;
  } else {
    // 2. Otherwise match a known stop in the dataset that has coordinates
    const stopHit = dataset.stops.find(
      (s) =>
        typeof s.lat === "number" &&
        typeof s.lng === "number" &&
        (includesCaseInsensitive(s.name, q) ||
          (s.bn && s.bn.includes(query.trim())) ||
          s.aliases.some((a) => includesCaseInsensitive(a, q)))
    );
    if (stopHit && typeof stopHit.lat === "number" && typeof stopHit.lng === "number") {
      refLat = stopHit.lat;
      refLng = stopHit.lng;
      referenceName = stopHit.name;
      referenceBn = stopHit.bn || undefined;
    }
  }

  if (refLat === null || refLng === null) return null;

  // Count actual BUS (non-Metro) routes per stop
  const busRouteCounts = new Map<string, number>();
  for (const r of dataset.routes) {
    if (r.op === "METRO") continue;
    for (const sName of r.stops) {
      const k = normalizeText(sName);
      busRouteCounts.set(k, (busRouteCounts.get(k) || 0) + 1);
    }
  }

  const refKey = normalizeText(referenceName);
  const options: NearestBusStopOption[] = [];

  for (const stop of dataset.stops) {
    if (typeof stop.lat !== "number" || typeof stop.lng !== "number") continue;
    if (normalizeText(stop.name) === refKey) continue;
    const busCount = busRouteCounts.get(normalizeText(stop.name)) ?? 0;
    if (busCount === 0) continue;

    const straightM = haversineKm(refLat, refLng, stop.lat, stop.lng) * 1000;
    const streetM = Math.max(50, Math.round((straightM * 1.22) / 10) * 10);
    const roundedM =
      streetM >= 1000
        ? Math.round(streetM / 50) * 50
        : Math.round(streetM / 10) * 10;
    const walkMinutes = Math.max(1, Math.round(roundedM / 80));
    const distanceLabel =
      roundedM >= 1000
        ? `~${(roundedM / 1000).toFixed(1)} km`
        : `~${roundedM} m`;

    options.push({
      stop,
      busCount,
      distanceMeters: roundedM,
      distanceLabel,
      walkMinutes,
    });
  }

  options.sort((a, b) => a.distanceMeters - b.distanceMeters);
  if (options.length === 0) return null;

  return {
    referenceName,
    referenceBn,
    isLandmark,
    nearest: options.slice(0, limit),
  };
}

// =========================================================================
// Official Operational Kolkata Metro Interchanges & Multi-Line Routing
// =========================================================================

export interface MetroLineRef {
  line: "Blue" | "Green" | "Orange" | "Purple" | "Yellow";
  code: string;
  slug: string;
  colorHex: string;
  label: string;
}

export const METRO_LINE_REFS: Record<MetroLineRef["line"], MetroLineRef> = {
  Blue: {
    line: "Blue",
    code: "Metro Blue Line",
    slug: "metro-blue-line",
    colorHex: "#0284C7",
    label: "Blue Line",
  },
  Green: {
    line: "Green",
    code: "Metro Green Line",
    slug: "metro-green-line",
    colorHex: "#059669",
    label: "Green Line",
  },
  Orange: {
    line: "Orange",
    code: "Metro Orange Line",
    slug: "metro-orange-line",
    colorHex: "#EA580C",
    label: "Orange Line",
  },
  Purple: {
    line: "Purple",
    code: "Metro Purple Line",
    slug: "metro-purple-line",
    colorHex: "#7C3AED",
    label: "Purple Line",
  },
  Yellow: {
    line: "Yellow",
    code: "Metro Yellow Line",
    slug: "metro-yellow-line",
    colorHex: "#CA8A04",
    label: "Yellow Line",
  },
};

export interface MetroInterchangeInfo {
  station: string;
  lines: MetroLineRef["line"][];
  note: string;
  railInterchange?: string;
}

export const METRO_INTERCHANGES: MetroInterchangeInfo[] = [
  {
    station: "Esplanade",
    lines: ["Blue", "Green"],
    note: "Central interchange connecting Howrah/Sealdah/Sector V (Green) with Dakshineswar/Park St/Kalighat/Garia (Blue).",
  },
  {
    station: "Noapara",
    lines: ["Blue", "Yellow"],
    note: "Change here between North–South (Blue) and Airport / Dum Dum Cantonment corridor (Yellow).",
  },
  {
    station: "Kavi Subhash (New Garia)",
    lines: ["Blue", "Orange"],
    note: "Southern hub connecting Blue Line with EM Bypass / Ruby / Science City / Beleghata (Orange Line).",
    railInterchange: "New Garia Railway Station",
  },
];

export const METRO_RAIL_CONNECTIONS: Record<string, string> = {
  Howrah: "Howrah Junction (Indian Railways & Ferry Ghat)",
  Sealdah: "Sealdah Railway Station (Eastern Railway)",
  Majherhat: "Majherhat Suburban Railway Station",
  "Dum Dum": "Dum Dum Junction (Suburban Rail)",
  Dakshineswar: "Dakshineswar Railway Station & Temple Skywalk",
  Baranagar: "Baranagar Road Railway Station",
};

export function getMetroInterchangeAt(
  stationName: string
): MetroInterchangeInfo | null {
  const norm = normalizeText(stationName.split("(")[0]);
  return (
    METRO_INTERCHANGES.find(
      (ix) => normalizeText(ix.station.split("(")[0]) === norm
    ) ?? null
  );
}

export interface MetroLeg {
  lineRef: MetroLineRef;
  fromStation: string;
  toStation: string;
  stations: string[];
  stopsCount: number;
}

export interface MetroJourneyPlan {
  id: string;
  legs: MetroLeg[];
  transferStations: string[];
  totalStops: number;
  estMinutes: [number, number];
  estFareInr: [number, number];
  instruction: string;
}

function getCanonicalMetroRoutes(dataset: UnifiedDataset) {
  const out: { lineRef: MetroLineRef; stations: string[] }[] = [];
  const seen = new Set<string>();
  for (const r of dataset.routes) {
    if (r.op !== "METRO") continue;
    const match = (Object.keys(METRO_LINE_REFS) as MetroLineRef["line"][]).find(
      (l) => r.code.toLowerCase().includes(l.toLowerCase())
    );
    if (!match || seen.has(match)) continue;
    seen.add(match);
    out.push({ lineRef: METRO_LINE_REFS[match], stations: r.stops });
  }
  return out;
}

function buildMetroLeg(
  lineRef: MetroLineRef,
  lineStations: string[],
  fromIdx: number,
  toIdx: number
): MetroLeg {
  const slice =
    fromIdx <= toIdx
      ? lineStations.slice(fromIdx, toIdx + 1)
      : lineStations.slice(toIdx, fromIdx + 1).reverse();
  return {
    lineRef,
    fromStation: slice[0],
    toStation: slice[slice.length - 1],
    stations: slice,
    stopsCount: slice.length - 1,
  };
}

function makePlanFromLegs(legs: MetroLeg[], toDisplay: string): MetroJourneyPlan {
  const totalStops = legs.reduce((s, l) => s + l.stopsCount, 0);
  const transfers = legs.slice(0, -1).map((l) => l.toStation);
  const transferPenalty = transfers.length * 5;
  const minMins = Math.max(4, Math.round(totalStops * 2.2) + transferPenalty);
  const maxMins = Math.max(minMins + 4, Math.round(totalStops * 2.9) + transferPenalty + 3);
  const estFare: [number, number] =
    totalStops <= 2
      ? [5, 10]
      : totalStops <= 6
      ? [10, 20]
      : [15, Math.min(35, 20 + transfers.length * 5)];

  let instruction = "";
  if (legs.length === 1) {
    instruction = `Take the ${legs[0].lineRef.label} directly from ${legs[0].fromStation} to ${legs[0].toStation}.`;
  } else {
    const parts = legs.slice(0, -1).map(
      (leg, i) =>
        `change at ${leg.toStation} from ${leg.lineRef.label} to ${legs[i + 1].lineRef.label}`
    );
    instruction = `Take the ${legs[0].lineRef.label} from ${legs[0].fromStation}, ${parts.join(", then ")} to reach ${toDisplay}.`;
  }

  return {
    id: legs.map((l) => `${l.lineRef.line}:${l.fromStation}-${l.toStation}`).join("|"),
    legs,
    transferStations: transfers,
    totalStops,
    estMinutes: [minMins, maxMins],
    estFareInr: estFare,
    instruction,
  };
}

function matchStationIndex(
  stations: string[],
  searchTerms: { term: string }[]
): number {
  for (let i = 0; i < stations.length; i++) {
    const st = stations[i];
    if (
      searchTerms.some(
        (t) =>
          normalizeText(st) === normalizeText(t.term) ||
          normalizeText(st.split("(")[0]) === normalizeText(t.term.split("(")[0])
      )
    ) {
      return i;
    }
  }
  return -1;
}

/**
 * Computes direct, 1-interchange, and 2-interchange Kolkata Metro paths
 * across Blue, Green, Orange, Purple, and Yellow lines.
 */
export function findMetroInterchangeJourneys(
  dataset: UnifiedDataset,
  fromName: string,
  toName: string
): MetroJourneyPlan[] {
  if (!fromName || !toName || normalizeText(fromName) === normalizeText(toName)) {
    return [];
  }

  const lines = getCanonicalMetroRoutes(dataset);
  const fromTerms = expandStopTerms(dataset, fromName);
  const toTerms = expandStopTerms(dataset, toName);

  const fromHits: { lineRef: MetroLineRef; stations: string[]; idx: number }[] = [];
  const toHits: { lineRef: MetroLineRef; stations: string[]; idx: number }[] = [];

  for (const l of lines) {
    const fi = matchStationIndex(l.stations, fromTerms);
    if (fi !== -1) fromHits.push({ ...l, idx: fi });
    const ti = matchStationIndex(l.stations, toTerms);
    if (ti !== -1) toHits.push({ ...l, idx: ti });
  }

  if (fromHits.length === 0 || toHits.length === 0) return [];

  const plans: MetroJourneyPlan[] = [];
  const seen = new Set<string>();

  // 0 transfers (direct same line)
  for (const f of fromHits) {
    for (const t of toHits) {
      if (f.lineRef.line === t.lineRef.line && f.idx !== t.idx) {
        const leg = buildMetroLeg(f.lineRef, f.stations, f.idx, t.idx);
        const plan = makePlanFromLegs([leg], t.stations[t.idx]);
        if (!seen.has(plan.id)) {
          seen.add(plan.id);
          plans.push(plan);
        }
      }
    }
  }

  if (plans.length > 0) return plans;

  // 1 transfer via official interchange
  for (const f of fromHits) {
    for (const t of toHits) {
      if (f.lineRef.line === t.lineRef.line) continue;
      for (const ix of METRO_INTERCHANGES) {
        if (!ix.lines.includes(f.lineRef.line) || !ix.lines.includes(t.lineRef.line)) {
          continue;
        }
        const fIx = matchStationIndex(f.stations, [{ term: ix.station }]);
        const tIx = matchStationIndex(t.stations, [{ term: ix.station }]);
        if (fIx === -1 || tIx === -1) continue;

        const leg1 = buildMetroLeg(f.lineRef, f.stations, f.idx, fIx);
        const leg2 = buildMetroLeg(t.lineRef, t.stations, tIx, t.idx);
        const plan = makePlanFromLegs([leg1, leg2], t.stations[t.idx]);
        if (!seen.has(plan.id)) {
          seen.add(plan.id);
          plans.push(plan);
        }
      }
    }
  }

  if (plans.length > 0) {
    return plans.sort((a, b) => a.totalStops - b.totalStops).slice(0, 2);
  }

  // 2 transfers (e.g. Green -> Blue -> Yellow for Howrah -> Airport)
  const lineMap = new Map(lines.map((l) => [l.lineRef.line, l]));
  for (const f of fromHits) {
    for (const t of toHits) {
      for (const ix1 of METRO_INTERCHANGES) {
        if (!ix1.lines.includes(f.lineRef.line)) continue;
        const midLineKey = ix1.lines.find((l) => l !== f.lineRef.line);
        if (!midLineKey) continue;
        for (const ix2 of METRO_INTERCHANGES) {
          if (ix2.station === ix1.station) continue;
          if (!ix2.lines.includes(midLineKey) || !ix2.lines.includes(t.lineRef.line)) {
            continue;
          }
          const midLine = lineMap.get(midLineKey);
          if (!midLine) continue;

          const fIx1 = matchStationIndex(f.stations, [{ term: ix1.station }]);
          const mIx1 = matchStationIndex(midLine.stations, [{ term: ix1.station }]);
          const mIx2 = matchStationIndex(midLine.stations, [{ term: ix2.station }]);
          const tIx2 = matchStationIndex(t.stations, [{ term: ix2.station }]);
          if (fIx1 === -1 || mIx1 === -1 || mIx2 === -1 || tIx2 === -1) continue;

          const leg1 = buildMetroLeg(f.lineRef, f.stations, f.idx, fIx1);
          const leg2 = buildMetroLeg(midLine.lineRef, midLine.stations, mIx1, mIx2);
          const leg3 = buildMetroLeg(t.lineRef, t.stations, tIx2, t.idx);
          const plan = makePlanFromLegs([leg1, leg2, leg3], t.stations[t.idx]);
          if (!seen.has(plan.id)) {
            seen.add(plan.id);
            plans.push(plan);
          }
        }
      }
    }
  }

  return plans.sort((a, b) => a.totalStops - b.totalStops).slice(0, 2);
}
