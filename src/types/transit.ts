export type OperatorType =
  | "WBTC"
  | "AC_VOLVO"
  | "PRIVATE"
  | "MINIBUS"
  | "ELECTRIC";

export type FrequencyTier =
  | "very_frequent"
  | "frequent"
  | "moderate"
  | "rare";

export type ConfidenceStatus = "verified" | "community" | "estimated";

export type Direction = "UP" | "DOWN";

export type SightingEventType = "spotted" | "boarded" | "waited_20m";

export type ReportIssueType =
  | "wrong_stop"
  | "cut_trip"
  | "diversion"
  | "timing_change"
  | "fare_change"
  | "other";

export type MetroLine = "Blue" | "Green" | "Purple" | "Orange";

export interface MetroConnection {
  station: string;
  line: MetroLine;
  approxDistanceMeters?: number;
  distanceLabel?: string;
  walkMinutes?: number;
  lat?: number;
  lng?: number;
}

export interface Stop {
  id: string;
  nameEn: string;
  nameBn: string;
  aliases: string[];
  lat: number;
  lng: number;
  landmarks: string;
  boardingNotes: string;
  nearestMetro?: MetroConnection;
  isInterchange?: boolean;
  zone:
    | "Central"
    | "North"
    | "South"
    | "East / Salt Lake"
    | "Howrah"
    | "Airport / New Town";
}

export interface ExtendedNetworkStop {
  name: string;
  routes: number;
  lat?: number;
  lng?: number;
}

export interface ExtendedNetworkRoute {
  code: string;
  kind: "government" | "private" | "mini" | "metro" | string;
  stops: string[];
  scope?: string;
  directional?: boolean;
  towards?: string;
}

export interface ExtendedNetworkData {
  routes: ExtendedNetworkRoute[];
  stops: ExtendedNetworkStop[];
  aliases: Record<string, string>;
}

export interface RouteStop {
  stopId: string;
  sequence: number;
  distanceFromStartKm: number;
}

export interface RouteSchedule {
  firstBusApprox: string; // 24h "HH:MM" in IST
  lastBusApprox: string; // 24h "HH:MM" in IST
  freqPeakMin: [number, number];
  freqOffPeakMin: [number, number];
  frequencyTier: FrequencyTier;
  isTimetableFixed: boolean;
}

export interface Route {
  id: string;
  slug: string;
  busNumber: string;
  operatorType: OperatorType;
  visualCue: string;
  bodyColorHex: string;
  stripeColorHex: string;
  boardTextBn: string;
  boardPronunciation: string;
  viaSummary: string;
  fareMinInr: number;
  fareMaxInr: number;
  supportsLiveApp: boolean;
  liveAppNote?: string;
  reliabilityStatus: ConfidenceStatus;
  lastVerifiedAt: string; // YYYY-MM-DD
  notes?: string;
  directions: Record<
    Direction,
    {
      label: string;
      boardTextBn: string;
      stops: RouteStop[];
      schedule: {
        weekday: RouteSchedule;
        weekend: RouteSchedule;
      };
    }
  >;
}

export interface Sighting {
  id: string;
  routeId: string;
  stopId?: string;
  direction: Direction;
  eventType: SightingEventType;
  createdAt: string; // ISO string
}

export interface CommunityReport {
  id: string;
  routeId?: string;
  stopId?: string;
  issueType: ReportIssueType;
  note: string;
  createdAt: string;
}

export interface DirectJourneyLeg {
  route: Route;
  direction: Direction;
  fromStop: Stop;
  toStop: Stop;
  stopCount: number;
  distanceKm: number;
  estMinutesPeak: [number, number];
  estMinutesOffPeak: [number, number];
  estFareInr: [number, number];
}

export interface JourneyResult {
  id: string;
  type: "direct" | "transfer";
  legs: DirectJourneyLeg[];
  transferStop?: Stop;
  totalDistanceKm: number;
  totalMinutesPeak: [number, number];
  totalMinutesOffPeak: [number, number];
  totalFareInr: [number, number];
  score: number;
}

export interface PhraseCard {
  id: string;
  category: "boarding" | "ticket" | "stop" | "help";
  english: string;
  bengali: string;
  pronunciation: string;
  tip: string;
}
