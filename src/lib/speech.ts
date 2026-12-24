let activeAudio: HTMLAudioElement | null = null;

export function stopCurrentAudio(): void {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore pause errors
    }
    activeAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel errors
    }
  }
}

export interface PlayAudioResult {
  ok: boolean;
  mode: "mp3" | "bn-voice" | "phonetic-voice" | "unavailable";
  message: string;
}

/**
 * Plays real Bengali pronunciation audio with graceful offline fallbacks:
 * 1) Server-proxied Bengali MP3 via /api/tts (works even without OS Bengali voice pack)
 * 2) Browser speechSynthesis using an installed Bengali (bn) voice
 * 3) Browser speechSynthesis speaking the phonetic English spelling
 */
export async function playBengaliAudio(
  bengaliText: string,
  phoneticText?: string,
  onEnded?: () => void
): Promise<PlayAudioResult> {
  if (typeof window === "undefined") {
    return {
      ok: false,
      mode: "unavailable",
      message: "Audio playback is only available in the browser.",
    };
  }

  stopCurrentAudio();

  // 1. Primary: Real Bengali MP3 audio stream
  try {
    const url = `/api/tts?lang=bn&text=${encodeURIComponent(bengaliText.slice(0, 190))}`;
    const audio = new Audio(url);
    audio.preload = "auto";
    activeAudio = audio;

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error("Audio timeout"));
        }
      }, 6000);

      audio.onplaying = () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve();
        }
      };
      audio.onended = () => {
        if (activeAudio === audio) activeAudio = null;
        onEnded?.();
      };
      audio.onerror = () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(new Error("Audio element error"));
        }
      };

      const p = audio.play();
      if (p && typeof p.catch === "function") {
        p.catch((err) => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            reject(err);
          }
        });
      }
    });

    return {
      ok: true,
      mode: "mp3",
      message: "Playing Bengali audio.",
    };
  } catch {
    if (activeAudio) {
      activeAudio = null;
    }
  }

  // 2 & 3. Offline fallback: Browser Speech Synthesis
  if ("speechSynthesis" in window) {
    try {
      const synth = window.speechSynthesis;
      let voices = synth.getVoices();
      if (voices.length === 0) {
        await new Promise<void>((res) => {
          const timeout = setTimeout(res, 500);
          synth.onvoiceschanged = () => {
            clearTimeout(timeout);
            res();
          };
        });
        voices = synth.getVoices();
      }

      const bnVoice = voices.find((v) => v.lang.toLowerCase().startsWith("bn"));
      if (bnVoice) {
        const u = new SpeechSynthesisUtterance(bengaliText);
        u.voice = bnVoice;
        u.lang = bnVoice.lang;
        u.rate = 0.88;
        u.onend = () => onEnded?.();
        u.onerror = () => onEnded?.();
        synth.speak(u);
        return {
          ok: true,
          mode: "bn-voice",
          message: "Playing Bengali audio using your device voice.",
        };
      }

      if (phoneticText) {
        const enVoice =
          voices.find((v) => v.lang.toLowerCase() === "en-in") ||
          voices.find((v) => v.lang.toLowerCase().startsWith("en"));
        const u = new SpeechSynthesisUtterance(phoneticText);
        if (enVoice) u.voice = enVoice;
        u.lang = enVoice?.lang ?? "en-IN";
        u.rate = 0.86;
        u.onend = () => onEnded?.();
        u.onerror = () => onEnded?.();
        synth.speak(u);
        return {
          ok: true,
          mode: "phonetic-voice",
          message:
            "Offline fallback: no Bengali voice installed — playing phonetic pronunciation.",
        };
      }
    } catch {
      // Fall through to unavailable
    }
  }

  onEnded?.();
  return {
    ok: false,
    mode: "unavailable",
    message:
      "Couldn't play audio right now — show the bold Bengali text directly to the conductor.",
  };
}

// Keep legacy export name in case anything references it
export function speakText(text: string): boolean {
  void playBengaliAudio(text);
  return true;
}
