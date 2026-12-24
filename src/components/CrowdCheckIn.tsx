"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  AlertTriangle,
  Bus,
  CheckCircle2,
  Clock,
  Flag,
  Radio,
  X,
} from "lucide-react";
import { addSighting, formatRelativeTime, saveReport } from "@/lib/sightings";
import { notifySightingsUpdated, useSightings } from "@/lib/clientHooks";
import type {
  Direction,
  ReportIssueType,
  SightingEventType,
} from "@/types/transit";

interface CrowdCheckInProps {
  routeId: string;
  busNumber: string;
  direction: Direction;
  stopNames: string[];
}

export function CrowdCheckIn({
  routeId,
  busNumber,
  direction,
  stopNames,
}: CrowdCheckInProps) {
  const sightings = useSightings();
  const [selectedStop, setSelectedStop] = useState<string>(stopNames[0] ?? "");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);

  const effectiveStop = stopNames.includes(selectedStop)
    ? selectedStop
    : stopNames[0] ?? "";

  const routeSightings = sightings
    .filter((s) => s.routeId === routeId && s.direction === direction)
    .slice(0, 5);

  const handleCheckIn = (eventType: SightingEventType) => {
    addSighting(routeId, direction, eventType, effectiveStop);
    notifySightingsUpdated();
    const msg =
      eventType === "spotted"
        ? "Logged sighting! This helps other visitors know the bus is running."
        : eventType === "boarded"
        ? "Thanks for checking in! Have a smooth ride."
        : "Logged delay warning so other commuters know wait times are longer.";
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  return (
    <section className="rounded-2xl border border-[#e5e0d5] bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-emerald-600" />
            <h2 className="text-base font-bold text-zinc-900">
              Community Check-Ins &amp; Live Sightings
            </h2>
          </div>
          <p className="mt-1 text-xs text-zinc-600">
            No live GPS? Tap once when you spot or board{" "}
            <strong>{busNumber}</strong> to build live visibility and refine
            actual frequency.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setReportOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
        >
          <Flag className="h-3.5 w-3.5" />
          Report Issue / Diversion
        </button>
      </div>

      <div className="mt-4 rounded-xl border border-[#e5e0d5] bg-[#faf8f4] p-3">
        {routeSightings.length === 0 ? (
          <p className="text-xs font-medium text-zinc-500">
            No recent sightings logged yet for Bus {busNumber}. Be the first to
            check in below!
          </p>
        ) : (
          <ul className="space-y-2">
            {routeSightings.map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <span className="flex items-center gap-2 font-semibold text-zinc-800">
                  {s.eventType === "waited_20m" ? (
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  )}
                  {s.eventType === "spotted" &&
                    `Spotted at ${s.stopId ?? "on route"}`}
                  {s.eventType === "boarded" &&
                    `Boarded at ${s.stopId ?? "on route"}`}
                  {s.eventType === "waited_20m" &&
                    `Waited 20+ min (no bus) at ${s.stopId ?? "on route"}`}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500">
                  <Clock className="h-3 w-3" />
                  {formatRelativeTime(s.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 sm:w-64">
          <label
            htmlFor={`checkin-stop-${routeId}`}
            className="shrink-0 text-xs font-bold text-zinc-600"
          >
            Stop:
          </label>
          <select
            id={`checkin-stop-${routeId}`}
            value={effectiveStop}
            onChange={(e) => setSelectedStop(e.target.value)}
            className="w-full rounded-lg border border-[#d6cfc0] bg-white px-2.5 py-2 text-xs font-semibold text-zinc-800 focus:border-zinc-900 focus:outline-none"
          >
            {stopNames.map((name, i) => (
              <option key={`${name}-${i}`} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleCheckIn("spotted")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
          >
            <Radio className="h-3.5 w-3.5" />
            Just Saw It
          </button>
          <button
            type="button"
            onClick={() => handleCheckIn("boarded")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-2 text-xs font-bold text-[#facc15] transition hover:bg-zinc-800"
          >
            <Bus className="h-3.5 w-3.5" />
            I&apos;m On This Bus
          </button>
          <button
            type="button"
            onClick={() => handleCheckIn("waited_20m")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800 transition hover:bg-rose-100"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Waited 20+ Min
          </button>
        </div>
      </div>

      {feedback && (
        <p
          role="status"
          className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800"
        >
          {feedback}
        </p>
      )}

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        routeId={routeId}
        busNumber={busNumber}
        stopNames={stopNames}
      />
    </section>
  );
}

function ReportModal({
  open,
  onClose,
  routeId,
  busNumber,
  stopNames,
}: {
  open: boolean;
  onClose: () => void;
  routeId: string;
  busNumber: string;
  stopNames: string[];
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [issueType, setIssueType] = useState<ReportIssueType>("timing_change");
  const [stopName, setStopName] = useState<string>("");
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onDialogClose = () => {
      dialog.returnValue = "";
      setSubmitted(false);
      onClose();
    };
    dialog.addEventListener("close", onDialogClose);

    let cleanupPointer: (() => void) | undefined;
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };
      let pressedOutside = false;
      const onDown = (e: PointerEvent) => {
        pressedOutside = outside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && outside(e)) dialog.close();
      };
      dialog.addEventListener("pointerdown", onDown);
      dialog.addEventListener("pointerup", onUp);
      cleanupPointer = () => {
        dialog.removeEventListener("pointerdown", onDown);
        dialog.removeEventListener("pointerup", onUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", onDialogClose);
      cleanupPointer?.();
    };
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    saveReport(issueType, note.trim(), routeId, stopName || undefined);
    setSubmitted(true);
    setNote("");
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as React.DialogHTMLAttributes<HTMLDialogElement>)}
      className="m-auto w-[min(94vw,460px)] rounded-2xl border border-[#e5e0d5] bg-white p-0 text-zinc-900 shadow-2xl"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 id={titleId} className="text-base font-extrabold text-zinc-900">
              Report update for Bus {busNumber}
            </h1>
            <p className="mt-0.5 text-xs text-zinc-500">
              Help keep Kolkata routes, cut trips, and timings accurate.
            </p>
          </div>
          <form method="dialog">
            <button
              type="submit"
              aria-label="Close report dialog"
              className="rounded-full p-1.5 text-zinc-500 hover:bg-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </form>
        </div>

        {submitted ? (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
            <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600" />
            <p className="mt-2 text-sm font-bold text-emerald-900">
              Thank you — report saved!
            </p>
            <form method="dialog" className="mt-4">
              <button
                type="submit"
                className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-bold text-white"
              >
                Done
              </button>
            </form>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="issue-type"
                className="mb-1 block text-xs font-bold text-zinc-700"
              >
                What changed?
              </label>
              <select
                id="issue-type"
                value={issueType}
                onChange={(e) => setIssueType(e.target.value as ReportIssueType)}
                className="w-full rounded-lg border border-[#d6cfc0] px-3 py-2 text-sm font-medium focus:border-zinc-900 focus:outline-none"
              >
                <option value="timing_change">First / last bus or frequency changed</option>
                <option value="cut_trip">Cut trip (terminates early)</option>
                <option value="diversion">Temporary diversion / rally / Puja</option>
                <option value="wrong_stop">Wrong or missing stop</option>
                <option value="fare_change">Fare range changed</option>
                <option value="other">Other note</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="issue-stop"
                className="mb-1 block text-xs font-bold text-zinc-700"
              >
                Stop (optional)
              </label>
              <select
                id="issue-stop"
                value={stopName}
                onChange={(e) => setStopName(e.target.value)}
                className="w-full rounded-lg border border-[#d6cfc0] px-3 py-2 text-sm font-medium focus:border-zinc-900 focus:outline-none"
              >
                <option value="">General / whole route</option>
                {stopNames.map((n, i) => (
                  <option key={`${n}-${i}`} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="issue-note"
                className="mb-1 block text-xs font-bold text-zinc-700"
              >
                Details
              </label>
              <textarea
                id="issue-note"
                required
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g., Bus stops at Babughat before turning..."
                className="w-full rounded-lg border border-[#d6cfc0] px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="rounded-lg border border-zinc-200 px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-bold text-[#facc15] hover:bg-zinc-800"
              >
                Submit Report
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
