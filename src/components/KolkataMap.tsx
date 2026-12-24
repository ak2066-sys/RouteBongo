"use client";

import dynamic from "next/dynamic";
import type { KolkataMapProps } from "@/components/KolkataMapInner";

const DynamicKolkataMap = dynamic(
  () => import("@/components/KolkataMapInner"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[380px] w-full items-center justify-center rounded-2xl border border-[#e5e0d5] bg-[#f4f1ea] text-sm font-semibold text-zinc-500 sm:h-[440px]">
        Loading interactive Kolkata map…
      </div>
    ),
  }
);

export function KolkataMap(props: KolkataMapProps) {
  return <DynamicKolkataMap {...props} />;
}
