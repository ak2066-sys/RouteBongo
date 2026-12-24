import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "..", "src", "data");

async function runOverpass(query, retries = 2) {
  const endpoints = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
  ];
  let lastErr;
  for (let i = 0; i < endpoints.length * retries; i++) {
    const url = endpoints[i % endpoints.length];
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "RouteBongo-Kolkata-Bus-Guide/1.0",
        },
        body: "data=" + encodeURIComponent(query),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
      return await res.json();
    } catch (err) {
      lastErr = err;
      console.warn(`Attempt failed (${url}):`, err.message);
    }
  }
  throw lastErr;
}

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });

  console.log("1. Fetching Kolkata Metro stations from OpenStreetMap...");
  const metroQuery = `
    [out:json][timeout:25];
    node["railway"="station"]["station"="subway"](22.42,88.24,22.72,88.52);
    out body;
  `;
  const metroData = await runOverpass(metroQuery);
  const metros = (metroData.elements || [])
    .filter((e) => e.tags && e.tags.name)
    .map((m) => ({
      name: m.tags.name,
      bn: m.tags["name:bn"] || "",
      lat: m.lat,
      lng: m.lon,
    }));
  fs.writeFileSync(
    path.join(DATA_DIR, "osm-metros.json"),
    JSON.stringify(metros, null, 2)
  );
  console.log(`Saved ${metros.length} Metro stations to src/data/osm-metros.json`);

  console.log("2. Fetching Kolkata bus stops from OpenStreetMap...");
  const stopQuery = `
    [out:json][timeout:25];
    (
      node["highway"="bus_stop"]["name"](22.46,88.29,22.68,88.49);
    );
    out body 400;
  `;
  const stopData = await runOverpass(stopQuery);
  const seen = new Set();
  const busStops = [];
  for (const s of stopData.elements || []) {
    if (!s.tags?.name) continue;
    const key = `${s.tags.name.toLowerCase().trim()}_${s.lat.toFixed(3)}_${s.lon.toFixed(3)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    busStops.push({
      id: String(s.id),
      name: s.tags.name,
      bn: s.tags["name:bn"] || "",
      lat: s.lat,
      lng: s.lon,
    });
  }
  fs.writeFileSync(
    path.join(DATA_DIR, "osm-bus-stops.json"),
    JSON.stringify(busStops, null, 2)
  );
  console.log(`Saved ${busStops.length} unique OSM bus stops to src/data/osm-bus-stops.json`);

  console.log("3. Fetching Kolkata bus route relation directory from OpenStreetMap...");
  const routeQuery = `
    [out:json][timeout:25];
    relation["type"="route"]["route"="bus"](22.46,88.29,22.68,88.49);
    out tags 250;
  `;
  const routeData = await runOverpass(routeQuery);
  const seenRoutes = new Set();
  const osmRoutes = [];
  for (const r of routeData.elements || []) {
    const t = r.tags || {};
    const ref = (t.ref || "").trim();
    const name = (t.name || "").trim();
    if (!ref && !name) continue;
    const key = `${ref.toLowerCase()}|${(t.from || "").toLowerCase()}|${(t.to || "").toLowerCase()}`;
    if (seenRoutes.has(key)) continue;
    seenRoutes.add(key);
    osmRoutes.push({
      id: String(r.id),
      ref: ref || "Bus",
      name: name || `${t.from || ""} → ${t.to || ""}`.trim(),
      from: t.from || "",
      to: t.to || "",
      operator: t.operator || t.network || "",
      via: t.via || "",
    });
  }
  osmRoutes.sort((a, b) => a.ref.localeCompare(b.ref, undefined, { numeric: true }));
  fs.writeFileSync(
    path.join(DATA_DIR, "osm-routes-directory.json"),
    JSON.stringify(osmRoutes, null, 2)
  );
  console.log(`Saved ${osmRoutes.length} OSM bus route relations to src/data/osm-routes-directory.json`);
}

main().catch((err) => {
  console.error("Overpass fetch failed:", err);
  process.exit(1);
});
