import type {
  CommunityReport,
  Direction,
  ReportIssueType,
  Sighting,
  SightingEventType,
} from "@/types/transit";

const SIGHTINGS_KEY = "routebongo_sightings_v2";
const REPORTS_KEY = "routebongo_reports_v2";

export function loadSightings(): Sighting[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SIGHTINGS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Sighting[];
  } catch {
    return [];
  }
}

export function addSighting(
  routeId: string,
  direction: Direction,
  eventType: SightingEventType,
  stopId?: string
): Sighting[] {
  const current = loadSightings();
  const next: Sighting[] = [
    {
      id: `local-${Date.now()}`,
      routeId,
      stopId,
      direction,
      eventType,
      createdAt: new Date().toISOString(),
    },
    ...current,
  ].slice(0, 200);

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(SIGHTINGS_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }
  return next;
}

export function formatRelativeTime(isoString: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(isoString).getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function saveReport(
  issueType: ReportIssueType,
  note: string,
  routeId?: string,
  stopId?: string
): CommunityReport {
  const report: CommunityReport = {
    id: `rpt-${Date.now()}`,
    routeId,
    stopId,
    issueType,
    note,
    createdAt: new Date().toISOString(),
  };
  if (typeof window !== "undefined") {
    try {
      const existing = JSON.parse(
        window.localStorage.getItem(REPORTS_KEY) || "[]"
      ) as CommunityReport[];
      window.localStorage.setItem(
        REPORTS_KEY,
        JSON.stringify([report, ...existing].slice(0, 50))
      );
    } catch {
      // Ignore quota errors
    }
  }
  return report;
}
