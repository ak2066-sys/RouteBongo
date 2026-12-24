"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import type { UnifiedMetro, UnifiedStop } from "@/types/dataset";

export interface RoutePolylineSpec {
  coords: [number, number][];
  color: string;
  dashed?: boolean;
  label?: string;
}

export interface KolkataMapProps {
  stops: UnifiedStop[];
  metroStations?: UnifiedMetro[];
  fromStopName?: string;
  toStopName?: string;
  routePolylines?: RoutePolylineSpec[];
  orderedStopNames?: string[];
  showMetroPins?: boolean;
  onSelectFrom?: (stop: UnifiedStop) => void;
  onSelectTo?: (stop: UnifiedStop) => void;
  heightClass?: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function makeCircleIcon(
  bg: string,
  fg: string,
  label: string,
  size = 24,
  ring = "#ffffff"
) {
  return L.divIcon({
    className: "rb-pin",
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};color:${fg};border:2px solid ${ring};box-shadow:0 2px 8px rgba(17,24,39,0.28);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:${size <= 18 ? 8 : 11}px;line-height:1;">${label}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2 - 2],
  });
}

function metroColor(line: string): string {
  if (line === "Green") return "#059669";
  if (line === "Orange") return "#ea580c";
  if (line === "Purple") return "#7c3aed";
  if (line === "Yellow") return "#ca8a04";
  return "#0284c7";
}

function makeMetroIcon(line: string, interchangeLines?: string[]) {
  const c1 = metroColor(line);
  if (interchangeLines && interchangeLines.length >= 2) {
    const c2 = metroColor(interchangeLines[1]);
    return L.divIcon({
      className: "rb-pin",
      html: `<div style="width:24px;height:24px;border-radius:7px;background:linear-gradient(135deg,${c1} 50%,${c2} 50%);color:#ffffff;border:2.5px solid #ffffff;box-shadow:0 3px 10px rgba(17,24,39,0.38);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:12px;line-height:1;letter-spacing:-0.02em;">M</div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
      popupAnchor: [0, -14],
    });
  }
  return L.divIcon({
    className: "rb-pin",
    html: `<div style="width:22px;height:22px;border-radius:6px;background:${c1};color:#ffffff;border:2px solid #ffffff;box-shadow:0 2px 9px rgba(17,24,39,0.35);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:11px;line-height:1;">M</div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -13],
  });
}

const INTERCHANGE_LINES_BY_KEY: Record<string, string[]> = {
  esplanade: ["Blue", "Green"],
  noapara: ["Blue", "Yellow"],
  "kavi subhash": ["Blue", "Orange"],
};

export default function KolkataMapInner({
  stops,
  metroStations = [],
  fromStopName,
  toStopName,
  routePolylines = [],
  orderedStopNames,
  showMetroPins = true,
  onSelectFrom,
  onSelectTo,
  heightClass = "h-[380px] sm:h-[440px]",
}: KolkataMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const onSelectFromRef = useRef(onSelectFrom);
  const onSelectToRef = useRef(onSelectTo);

  useEffect(() => {
    onSelectFromRef.current = onSelectFrom;
    onSelectToRef.current = onSelectTo;
  }, [onSelectFrom, onSelectTo]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [22.5626, 88.3639],
      zoom: 12,
      scrollWheelZoom: false,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 18,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const boundsPoints: [number, number][] = [];

    const mappedStops = stops.filter(
      (s): s is UnifiedStop & { lat: number; lng: number } =>
        typeof s.lat === "number" && typeof s.lng === "number"
    );

    // 1. Route polylines
    for (const poly of routePolylines) {
      if (poly.coords.length < 2) continue;
      const line = L.polyline(poly.coords, {
        color: poly.color,
        weight: poly.dashed ? 4 : 5,
        opacity: 0.9,
        dashArray: poly.dashed ? "8 7" : undefined,
      }).addTo(group);
      if (poly.label) line.bindTooltip(poly.label, { sticky: true });
      boundsPoints.push(...poly.coords);
    }

    // 2. Metro stations (always visible ABOVE regular bus pins with line color + 'M' badge)
    if (showMetroPins) {
      const plottedMetros = new Set<string>();
      const busCoordKeys = new Set(
        mappedStops.map((s) => `${s.lat.toFixed(4)},${s.lng.toFixed(4)}`)
      );

      const addMetroMarker = (
        station: string,
        line: string,
        lat: number,
        lng: number,
        walkText?: string
      ) => {
        const key = station.split("(")[0].trim().toLowerCase();
        if (plottedMetros.has(key)) return;
        plottedMetros.add(key);

        const ixLines = INTERCHANGE_LINES_BY_KEY[key];
        const color = metroColor(line);
        // Slightly offset when sharing the exact same coordinate as a bus stop so BOTH pins stay visible
        const collides = busCoordKeys.has(`${lat.toFixed(4)},${lng.toFixed(4)}`);
        const mLat = collides ? lat + 0.00065 : lat;
        const mLng = collides ? lng + 0.00065 : lng;

        const labelLines = ixLines ? ixLines.join(" & ") : line;
        L.marker([mLat, mLng], {
          icon: makeMetroIcon(line, ixLines),
          zIndexOffset: ixLines ? 460 : 420,
        })
          .bindPopup(
            `<div style="min-width:180px;">
              <div style="font-size:10px;font-weight:800;color:${color};text-transform:uppercase;">${escapeHtml(labelLines)} Line Metro${ixLines ? " • Interchange" : ""}</div>
              <div style="font-size:13px;font-weight:800;color:#111827;margin-top:2px;">${escapeHtml(station)}</div>
              ${walkText ? `<div style="font-size:11px;color:#52525b;margin-top:3px;">${walkText}</div>` : ""}
            </div>`
          )
          .addTo(group);
      };

      for (const stop of mappedStops) {
        const m = stop.nearestMetro;
        if (!m) continue;
        L.polyline(
          [
            [stop.lat, stop.lng],
            [m.lat, m.lng],
          ],
          { color: metroColor(m.line), weight: 1.5, dashArray: "3 4", opacity: 0.55 }
        ).addTo(group);

        addMetroMarker(
          m.station,
          m.line,
          m.lat,
          m.lng,
          m.distanceLabel
            ? `Approx. <strong>${escapeHtml(m.distanceLabel)}</strong>${m.walkMinutes ? ` (~${m.walkMinutes} min walk)` : ""} from ${escapeHtml(stop.name)}`
            : undefined
        );
      }

      for (const m of metroStations) {
        addMetroMarker(m.station, m.line, m.lat, m.lng);
      }
    }

    // 3. Stop pins (all mapped stops from the 2,233-stop official/open dataset)
    const fromLower = fromStopName?.toLowerCase() ?? "";
    const toLower = toStopName?.toLowerCase() ?? "";

    for (const stop of mappedStops) {
      const stopLower = stop.name.toLowerCase();
      const isFrom = Boolean(fromLower && stopLower === fromLower);
      const isTo = Boolean(toLower && stopLower === toLower);
      const orderIdx = orderedStopNames
        ? orderedStopNames.findIndex((n) => n.toLowerCase() === stopLower)
        : -1;

      const isMajor = stop.routes >= 140;
      let icon = makeCircleIcon(
        isMajor ? "#111827" : "#0f766e",
        isMajor ? "#facc15" : "#ffffff",
        isMajor ? "★" : "•",
        isMajor ? 22 : 14
      );
      let zOffset = isMajor ? 200 : 100;

      if (orderIdx !== -1) {
        const isEnd =
          orderIdx === 0 || orderIdx === orderedStopNames!.length - 1;
        icon = makeCircleIcon(
          isEnd ? "#facc15" : "#111827",
          isEnd ? "#111827" : "#ffffff",
          String(orderIdx + 1),
          isEnd ? 28 : 22,
          isEnd ? "#111827" : "#ffffff"
        );
        zOffset = isEnd ? 500 : 350;
      }

      if (isFrom) {
        icon = makeCircleIcon("#059669", "#ffffff", "A", 28);
        zOffset = 700;
      } else if (isTo) {
        icon = makeCircleIcon("#dc2626", "#ffffff", "B", 28);
        zOffset = 700;
      }

      const marker = L.marker([stop.lat, stop.lng], {
        icon,
        zIndexOffset: zOffset,
      });

      const wrapper = document.createElement("div");
      wrapper.style.minWidth = "205px";

      const metroHtml = stop.nearestMetro
        ? `<div style="margin-top:6px;padding:4px 7px;border-radius:8px;background:#f0f9ff;border:1px solid #bae6fd;font-size:11px;color:#0c4a6e;font-weight:700;">
            Metro: ${escapeHtml(stop.nearestMetro.station)} (${escapeHtml(stop.nearestMetro.line)})
            ${stop.nearestMetro.distanceLabel ? ` • ${escapeHtml(stop.nearestMetro.distanceLabel)}${stop.nearestMetro.walkMinutes ? ` (~${stop.nearestMetro.walkMinutes}m walk)` : ""}` : ""}
          </div>`
        : "";

      wrapper.innerHTML = `
        <div style="font-size:14px;font-weight:800;color:#111827;">${escapeHtml(stop.name)}</div>
        ${stop.bn ? `<div style="font-size:13px;font-weight:700;color:#b45309;margin-top:1px;">${escapeHtml(stop.bn)}</div>` : ""}
        <div style="font-size:11px;color:#0f766e;font-weight:700;margin-top:2px;">${stop.routes} routes serve this stop</div>
        ${stop.aliases.length > 0 ? `<div style="font-size:10px;color:#71717a;margin-top:2px;">Also: ${escapeHtml(stop.aliases.slice(0, 3).join(", "))}</div>` : ""}
        ${metroHtml}
      `;

      if (onSelectFromRef.current || onSelectToRef.current) {
        const actions = document.createElement("div");
        actions.style.cssText = "display:flex;gap:6px;margin-top:8px;";

        if (onSelectFromRef.current) {
          const b = document.createElement("button");
          b.type = "button";
          b.textContent = "Set as From";
          b.style.cssText =
            "flex:1;padding:5px 8px;border-radius:8px;border:none;background:#059669;color:#fff;font-size:11px;font-weight:700;cursor:pointer;";
          b.onclick = () => {
            onSelectFromRef.current?.(stop);
            marker.closePopup();
          };
          actions.appendChild(b);
        }

        if (onSelectToRef.current) {
          const b = document.createElement("button");
          b.type = "button";
          b.textContent = "Set as To";
          b.style.cssText =
            "flex:1;padding:5px 8px;border-radius:8px;border:none;background:#dc2626;color:#fff;font-size:11px;font-weight:700;cursor:pointer;";
          b.onclick = () => {
            onSelectToRef.current?.(stop);
            marker.closePopup();
          };
          actions.appendChild(b);
        }

        wrapper.appendChild(actions);
      }

      marker.bindPopup(wrapper);
      marker.addTo(group);

      if (isFrom || isTo || orderIdx !== -1) {
        boundsPoints.push([stop.lat, stop.lng]);
      }
    }

    if (boundsPoints.length >= 2) {
      map.fitBounds(boundsPoints, { padding: [36, 36], maxZoom: 14 });
    } else if (boundsPoints.length === 1) {
      map.setView(boundsPoints[0], 14);
    } else if (mappedStops.length > 0 && !orderedStopNames) {
      const pts = mappedStops.map((s) => [s.lat, s.lng] as [number, number]);
      map.fitBounds(pts, { padding: [24, 24], maxZoom: 12 });
    }
  }, [
    stops,
    metroStations,
    fromStopName,
    toStopName,
    routePolylines,
    orderedStopNames,
    showMetroPins,
  ]);

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden rounded-2xl border border-[#e5e0d5] bg-[#eae6dd] ${heightClass}`}
      aria-label="Interactive Kolkata bus stops and route map"
    />
  );
}
