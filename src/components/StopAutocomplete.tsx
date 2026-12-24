"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { MapPin, TrainFront, X } from "lucide-react";
import {
  POPULAR_LANDMARKS,
  findNearestBusStopsForQuery,
  searchUnifiedStops,
} from "@/lib/unifiedData";
import { includesCaseInsensitive } from "@/lib/search";
import type { UnifiedDataset, UnifiedStop } from "@/types/dataset";

interface StopAutocompleteProps {
  label: string;
  placeholder: string;
  dataset: UnifiedDataset | null;
  selectedStop: UnifiedStop | null;
  onSelect: (stop: UnifiedStop | null) => void;
  excludeStopName?: string;
}

export function StopAutocomplete({
  label,
  placeholder,
  dataset,
  selectedStop,
  onSelect,
  excludeStopName,
}: StopAutocompleteProps) {
  const inputId = useId();
  const listId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [draftQuery, setDraftQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);

  const query = isOpen ? draftQuery : (selectedStop?.name ?? "");

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const matches = useMemo(() => {
    if (!dataset) return [];
    const searchStr =
      selectedStop && draftQuery === selectedStop.name ? "" : draftQuery;
    const stopMatches = searchUnifiedStops(dataset, searchStr, 10).filter(
      (s) => s.name !== excludeStopName
    );

    if (!searchStr.trim()) {
      return stopMatches.slice(0, 8);
    }

    // Also include famous Kolkata landmarks without a direct bus stop (e.g. Eden Gardens, Victoria Memorial)
    const q = searchStr.trim();
    const existing = new Set(stopMatches.map((s) => s.name.toLowerCase()));
    const landmarkMatches: UnifiedStop[] = [];
    for (const lm of POPULAR_LANDMARKS) {
      if (existing.has(lm.name.toLowerCase()) || lm.name === excludeStopName) {
        continue;
      }
      const hit =
        includesCaseInsensitive(lm.name, q) ||
        lm.bn.includes(q) ||
        lm.aliases.some((a) => includesCaseInsensitive(a, q));
      if (!hit) continue;

      const near = findNearestBusStopsForQuery(dataset, lm.name, 1)?.nearest[0];
      landmarkMatches.push({
        name: lm.name,
        bn: lm.bn,
        aliases: near
          ? [`Nearest bus stop: ${near.stop.name} (${near.distanceLabel})`]
          : [],
        routes: 0,
        lat: lm.lat,
        lng: lm.lng,
        nearestMetro: near?.stop.nearestMetro ?? null,
      });
    }

    return [...stopMatches, ...landmarkMatches].slice(0, 8);
  }, [dataset, draftQuery, selectedStop, excludeStopName]);

  const handleChoose = (stop: UnifiedStop) => {
    onSelect(stop);
    setDraftQuery(stop.name);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIsOpen(true);
      setHighlightIdx((i) => Math.min(i + 1, Math.max(matches.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === "Escape") {
      setIsOpen(false);
    } else if (e.key === "Enter") {
      if (e.nativeEvent.isComposing || e.keyCode === 229) return;
      if (isOpen && matches[highlightIdx]) {
        e.preventDefault();
        handleChoose(matches[highlightIdx]);
      }
    }
  };

  return (
    <div ref={containerRef} className="relative flex-1">
      <label
        htmlFor={inputId}
        className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-600"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        <MapPin className="pointer-events-none absolute left-3 h-4 w-4 text-amber-600" />
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          value={query}
          placeholder={dataset ? placeholder : "Loading Kolkata stops…"}
          onFocus={() => {
            setDraftQuery(selectedStop?.name ?? "");
            setIsOpen(true);
            setHighlightIdx(0);
          }}
          onChange={(e) => {
            const val = e.target.value;
            setDraftQuery(val);
            setIsOpen(true);
            setHighlightIdx(0);
            if (!val.trim()) onSelect(null);
          }}
          onKeyDown={handleKeyDown}
          className="w-full rounded-xl border border-[#d6cfc0] bg-white py-3 pl-9 pr-9 text-sm font-semibold text-zinc-900 placeholder:font-normal placeholder:text-zinc-400 shadow-xs transition focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#facc15]/60"
        />
        {(query || selectedStop) && (
          <button
            type="button"
            aria-label={`Clear ${label} stop`}
            onClick={() => {
              onSelect(null);
              setDraftQuery("");
              setIsOpen(true);
            }}
            className="absolute right-2.5 rounded-full p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {isOpen && (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-72 overflow-y-auto rounded-xl border border-[#d6cfc0] bg-white p-1.5 shadow-xl"
        >
          {!dataset ? (
            <li className="px-3 py-3 text-sm text-zinc-500">
              Loading Kolkata stops…
            </li>
          ) : matches.length === 0 ? (
            <li className="px-3 py-3 text-sm text-zinc-500">
              No stop found matching “{draftQuery}”. Try{" "}
              <strong className="text-zinc-700">Howrah Station</strong>,{" "}
              <strong className="text-zinc-700">Eden Gardens</strong>, or{" "}
              <strong className="text-zinc-700">Dharmatala</strong>.
            </li>
          ) : (
            matches.map((stop, idx) => {
              const highlighted = idx === highlightIdx;
              return (
                <li key={stop.name} role="option" aria-selected={highlighted}>
                  <button
                    type="button"
                    onMouseEnter={() => setHighlightIdx(idx)}
                    onClick={() => handleChoose(stop)}
                    className={`flex w-full items-start justify-between gap-3 rounded-lg px-3 py-2 text-left transition ${
                      highlighted ? "bg-amber-50" : "hover:bg-zinc-50"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="text-sm font-bold text-zinc-900">
                          {stop.name}
                        </span>
                        {stop.bn && (
                          <span className="font-bn text-xs font-medium text-amber-800">
                            {stop.bn}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-[11px] text-zinc-500">
                        {stop.routes === 0 && stop.aliases[0]
                          ? stop.aliases[0]
                          : `${stop.routes} route${stop.routes === 1 ? "" : "s"}${
                              stop.aliases.length > 0
                                ? ` • Also: ${stop.aliases.slice(0, 2).join(", ")}`
                                : ""
                            }`}
                      </p>
                    </div>
                    {stop.nearestMetro && (
                      <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-sky-900">
                        <TrainFront className="h-3 w-3" />
                        {stop.nearestMetro.line}
                        {stop.nearestMetro.distanceLabel
                          ? ` • ${stop.nearestMetro.distanceLabel}`
                          : ""}
                      </span>
                    )}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
