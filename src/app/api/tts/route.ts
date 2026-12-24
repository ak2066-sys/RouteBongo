import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const text = (searchParams.get("text") ?? "").trim();
  const lang = searchParams.get("lang") === "en" ? "en" : "bn";

  if (!text) {
    return NextResponse.json({ error: "Missing text" }, { status: 400 });
  }
  if (text.length > 200) {
    return NextResponse.json({ error: "Text too long" }, { status: 400 });
  }

  const upstream = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(
    lang
  )}&client=tw-ob&q=${encodeURIComponent(text)}`;

  try {
    const res = await fetch(upstream, {
      headers: {
        "User-Agent": "Mozilla/5.0",
        Accept: "audio/mpeg,*/*",
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Upstream TTS unavailable" },
        { status: 502 }
      );
    }

    const audioBuffer = await res.arrayBuffer();
    if (audioBuffer.byteLength < 100) {
      return NextResponse.json(
        { error: "Empty audio response" },
        { status: 502 }
      );
    }

    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(audioBuffer.byteLength),
        "Cache-Control": "public, max-age=86400, immutable",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to generate audio" },
      { status: 502 }
    );
  }
}
