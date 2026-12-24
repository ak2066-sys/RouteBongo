export type UnifiedOperator =
  | "WBTC"
  | "AC_VOLVO"
  | "PRIVATE"
  | "MINIBUS"
  | "METRO";

export interface UnifiedMetro {
  station: string;
  line: "Blue" | "Green" | "Orange" | "Purple" | "Yellow" | string;
  approxDistanceMeters?: number;
  distanceLabel?: string;
  walkMinutes?: number;
  lat: number;
  lng: number;
}

export interface UnifiedStop {
  name: string;
  bn: string;
  aliases: string[];
  routes: number;
  lat: number | null;
  lng: number | null;
  nearestMetro: UnifiedMetro | null;
}

export type RouteSource = "official_wbtc" | "community_directory" | "metro";

export interface UnifiedRoute {
  slug: string;
  code: string;
  kind: "government" | "private" | "mini" | "metro" | string;
  source: RouteSource;
  op: UnifiedOperator;
  bodyColor: string;
  stripeColor: string;
  visualCue: string;
  boardTextBn: string;
  from: string;
  to: string;
  towards: string;
  stops: string[];
  stopCount: number;
  estKm: number;
  fareMin: number;
  fareMax: number;
  supportsLiveApp: boolean;
}

export interface UnifiedDataset {
  meta: {
    totalRoutes: number;
    officialWbtcRoutes: number;
    communityRoutes: number;
    metroLines: number;
    totalStops: number;
    mappedStops: number;
    generatedAt: string;
    source: string;
  };
  metroStations: UnifiedMetro[];
  aliases: Record<string, string>;
  stops: UnifiedStop[];
  routes: UnifiedRoute[];
}

export interface UnifiedJourneyMatch {
  route: UnifiedRoute;
  boardStop: string;
  alightStop: string;
  intermediateStops: string[];
  stopCount: number;
  originatesAtFrom: boolean;
  isExactDest: boolean;
  nearbyWalkNote?: string;
  estMinutesPeak: [number, number];
  estMinutesOffPeak: [number, number];
  estDistanceKm: number;
  estFareInr: [number, number];
  sortMinutes: number;
}
