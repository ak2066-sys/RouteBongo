"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Banknote, Loader2, Square, Volume2, X } from "lucide-react";
import { playBengaliAudio, stopCurrentAudio } from "@/lib/speech";

interface ConductorCardModalProps {
  open: boolean;
  onClose: () => void;
  busNumber: string;
  destinationName: string;
  destinationBn?: string;
  fareEstimate?: [number, number];
  boardingName?: string;
}

export function ConductorCardModal({
  open,
  onClose,
  busNumber,
  destinationName,
  destinationBn,
  fareEstimate,
  boardingName,
}: ConductorCardModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      stopCurrentAudio();
      setIsPlayingAudio(false);
      setIsLoadingAudio(false);
      dialog.returnValue = "";
      onClose();
    };
    dialog.addEventListener("close", handleClose);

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
      dialog.removeEventListener("close", handleClose);
      cleanupPointer?.();
    };
  }, [onClose]);

  const stopDisplayBn = destinationBn || destinationName;
  const bengaliPhrase = `দয়া করে ${stopDisplayBn} এলে আমাকে একটু বলে দেবেন।`;
  const phoneticPhrase = `Doya kore ${destinationName} ele amake ektu bole deben.`;

  const handleSpeak = async () => {
    if (isPlayingAudio) {
      stopCurrentAudio();
      setIsPlayingAudio(false);
      setSpeechNotice(null);
      return;
    }
    setIsLoadingAudio(true);
    setSpeechNotice(null);
    const res = await playBengaliAudio(bengaliPhrase, phoneticPhrase, () => {
      setIsPlayingAudio(false);
    });
    setIsLoadingAudio(false);
    setIsPlayingAudio(res.ok);
    setSpeechNotice(res.message);
    if (!res.ok) setTimeout(() => setSpeechNotice(null), 4000);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as React.DialogHTMLAttributes<HTMLDialogElement>)}
      className="m-auto w-[min(94vw,540px)] rounded-3xl border-2 border-zinc-900 bg-[#facc15] p-0 text-zinc-950 shadow-2xl"
    >
      <div className="flex flex-col p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center rounded-full bg-zinc-950 px-3 py-1 font-mono text-xs font-bold text-[#facc15]">
              BUS {busNumber} • SHOW TO CONDUCTOR
            </span>
            <h1
              id={titleId}
              className="mt-2 text-sm font-bold uppercase tracking-wide text-zinc-900/80"
            >
              Please tell me when my stop arrives
            </h1>
          </div>
          <form method="dialog">
            <button
              type="submit"
              autoFocus
              aria-label="Close conductor card"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-zinc-950/10 text-zinc-950 transition hover:bg-zinc-950/20"
            >
              <X className="h-5 w-5" />
            </button>
          </form>
        </div>

        <div className="mt-5 rounded-2xl bg-zinc-950 px-5 py-6 text-center text-white shadow-inner">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#facc15]">
            Destination Stop
          </p>
          <p className="font-bn mt-2 text-4xl font-bold leading-snug tracking-tight text-white sm:text-5xl">
            {stopDisplayBn}
          </p>
          {destinationBn && (
            <p className="mt-2 text-lg font-bold text-amber-200">
              {destinationName}
            </p>
          )}
          <div className="my-4 h-px w-full bg-white/15" />
          <p className="font-bn text-xl font-semibold leading-relaxed text-[#facc15] sm:text-2xl">
            “{bengaliPhrase}”
          </p>
          <p className="mt-2 text-sm font-medium text-zinc-300">
            Say: <em className="text-white">{phoneticPhrase}</em>
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={isLoadingAudio}
            onClick={handleSpeak}
            className="flex items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 py-3 text-sm font-bold text-white transition hover:bg-zinc-800 disabled:opacity-60"
          >
            {isLoadingAudio ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-[#facc15]" />
                Loading Audio…
              </>
            ) : isPlayingAudio ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current text-[#facc15]" />
                Stop Audio
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-[#facc15]" />
                Play Bengali Audio
              </>
            )}
          </button>

          <div className="flex items-center gap-2.5 rounded-xl border border-zinc-950/15 bg-white/80 px-3.5 py-2.5 text-xs font-semibold text-zinc-900">
            <Banknote className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>
              {fareEstimate
                ? `Est. fare: ₹${fareEstimate[0]}–₹${fareEstimate[1]}`
                : "Keep ₹10 / ₹20 notes ready"}
              {boardingName ? ` from ${boardingName}` : ""}
            </span>
          </div>
        </div>

        {speechNotice && (
          <p
            role="status"
            className="mt-2 text-center text-xs font-semibold text-zinc-900/80"
          >
            {speechNotice}
          </p>
        )}

        <p className="mt-4 text-center text-xs font-medium text-zinc-900/75">
          Tap outside or press{" "}
          <kbd className="rounded bg-zinc-950/10 px-1.5 py-0.5 font-mono text-[10px]">
            Esc
          </kbd>{" "}
          to close • Always keep your paper ticket until exiting.
        </p>
      </div>
    </dialog>
  );
}
