"use client";

import { useMemo, useState } from "react";
import { Loader2, Square, Volume2 } from "lucide-react";
import { PHRASE_CARDS } from "@/data/phrases";
import { useUnifiedDataset } from "@/lib/clientHooks";
import { playBengaliAudio, stopCurrentAudio } from "@/lib/speech";

export function PhrasesClient() {
  const { dataset } = useUnifiedDataset();
  const [stopName, setStopName] = useState("Park Circus");
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    text: string;
    tone: "ok" | "warn";
  } | null>(null);

  const popularStops = useMemo(() => {
    if (!dataset) return [];
    return dataset.stops.filter((s) => s.bn).slice(0, 60);
  }, [dataset]);

  const selectedStop =
    popularStops.find((s) => s.name === stopName) ??
    dataset?.stops.find((s) => s.name === stopName) ?? {
      name: stopName,
      bn: stopName === "Park Circus" ? "পার্ক সার্কাস" : "এসপ্ল্যানেড",
    };

  const handleTogglePlay = async (id: string, bnText: string, pronText: string) => {
    if (playingId === id) {
      stopCurrentAudio();
      setPlayingId(null);
      setNotice(null);
      return;
    }

    setLoadingId(id);
    setPlayingId(null);
    setNotice(null);

    const res = await playBengaliAudio(bnText, pronText, () => {
      setPlayingId((cur) => (cur === id ? null : cur));
    });

    setLoadingId((cur) => (cur === id ? null : cur));
    if (res.ok) {
      setPlayingId(id);
      setNotice({
        text: res.message,
        tone: res.mode === "phonetic-voice" ? "warn" : "ok",
      });
    } else {
      setNotice({ text: res.message, tone: "warn" });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-[#e5e0d5] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold text-zinc-900">
            Personalize cards with your destination stop
          </p>
          <p className="text-xs text-zinc-500">
            Every phrase below updates automatically with Bengali script &amp;
            natural Bengali audio playback.
          </p>
        </div>

        <select
          aria-label="Choose destination stop for phrase cards"
          value={stopName}
          onChange={(e) => {
            stopCurrentAudio();
            setPlayingId(null);
            setStopName(e.target.value);
          }}
          className="rounded-xl border border-[#d6cfc0] bg-[#faf8f4] px-3 py-2.5 text-sm font-bold text-zinc-900 focus:border-zinc-900 focus:outline-none sm:w-72"
        >
          {popularStops.length === 0 ? (
            <option value="Park Circus">Park Circus (পার্ক সার্কাস)</option>
          ) : (
            popularStops.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name} {s.bn ? `(${s.bn})` : ""}
              </option>
            ))
          )}
        </select>
      </div>

      {notice && (
        <p
          role="status"
          className={`rounded-xl px-4 py-2 text-xs font-semibold ${
            notice.tone === "ok"
              ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border border-amber-200 bg-amber-50 text-amber-900"
          }`}
        >
          {notice.text}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {PHRASE_CARDS.map((card) => {
          const en = card.english.replace("[Stop]", selectedStop.name);
          const bn = card.bengali.replace(
            "[Stop]",
            selectedStop.bn || selectedStop.name
          );
          const pron = card.pronunciation.replace("[Stop]", selectedStop.name);
          const isLoading = loadingId === card.id;
          const isPlaying = playingId === card.id;

          return (
            <article
              key={card.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#e5e0d5] bg-white shadow-xs"
            >
              <div className="bg-zinc-950 p-5 text-white">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#facc15]">
                  {card.category}
                </p>
                <p className="font-bn mt-2 text-2xl font-bold leading-snug text-white">
                  {bn}
                </p>
                <p className="mt-2 text-xs text-zinc-300">
                  Say: <em className="text-white">{pron}</em>
                </p>
              </div>

              <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                <div>
                  <p className="text-sm font-bold text-zinc-900">{en}</p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                    {card.tip}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleTogglePlay(card.id, bn, pron)}
                  className={`inline-flex w-fit items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                    isPlaying
                      ? "bg-zinc-900 text-[#facc15] hover:bg-zinc-800"
                      : "bg-[#facc15] text-zinc-950 hover:bg-amber-400"
                  } disabled:opacity-60`}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Loading…
                    </>
                  ) : isPlaying ? (
                    <>
                      <Square className="h-3 w-3 fill-current" />
                      Stop Audio
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5" />
                      Play Audio
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
