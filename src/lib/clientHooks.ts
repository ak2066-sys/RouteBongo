"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  getCachedDataset,
  getKolkataISTContext,
  loadUnifiedDataset,
  type ISTContext,
} from "@/lib/unifiedData";
import { loadSightings } from "@/lib/sightings";
import type { Sighting } from "@/types/transit";
import type { UnifiedDataset } from "@/types/dataset";

const SIGHTING_EVENT = "pathamitra:sightings-updated";

export function notifySightingsUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SIGHTING_EVENT));
  }
}

let cachedRawSightings: Sighting[] = [];
let cachedSightingsJson = "";
const EMPTY_SIGHTINGS: Sighting[] = [];

function getSightingsSnapshot(): Sighting[] {
  const fresh = loadSightings();
  const serialized = JSON.stringify(fresh);
  if (serialized !== cachedSightingsJson) {
    cachedSightingsJson = serialized;
    cachedRawSightings = fresh;
  }
  return cachedRawSightings;
}

function getSightingsServerSnapshot(): Sighting[] {
  return EMPTY_SIGHTINGS;
}

function subscribeSightings(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(SIGHTING_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(SIGHTING_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

export function useSightings(): Sighting[] {
  return useSyncExternalStore(
    subscribeSightings,
    getSightingsSnapshot,
    getSightingsServerSnapshot
  );
}

let cachedIst: ISTContext | null = null;
let cachedIstMinuteKey = "";

function getIstSnapshot(): ISTContext {
  const next = getKolkataISTContext();
  const key = `${next.timeLabel}-${next.trafficBand}-${next.isWeekend}`;
  if (key !== cachedIstMinuteKey) {
    cachedIstMinuteKey = key;
    cachedIst = next;
  }
  return cachedIst!;
}

function getIstServerSnapshot(): ISTContext | null {
  return null;
}

function subscribeIst(callback: () => void): () => void {
  const timer = setInterval(callback, 60_000);
  return () => clearInterval(timer);
}

export function useKolkataIST(): ISTContext | null {
  return useSyncExternalStore(
    subscribeIst,
    getIstSnapshot,
    getIstServerSnapshot
  );
}

export function useUnifiedDataset(): {
  dataset: UnifiedDataset | null;
  error: string | null;
} {
  const [dataset, setDataset] = useState<UnifiedDataset | null>(() =>
    getCachedDataset()
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (dataset) return;
    let active = true;
    loadUnifiedDataset()
      .then((d) => {
        if (active) setDataset(d);
      })
      .catch(() => {
        if (active) setError("Could not load Kolkata route dataset.");
      });
    return () => {
      active = false;
    };
  }, [dataset]);

  return { dataset, error };
}
