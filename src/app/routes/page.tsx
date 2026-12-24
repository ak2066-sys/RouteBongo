import { Suspense } from "react";
import { RoutesDirectoryClient } from "@/components/RoutesDirectoryClient";

export default function RoutesPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900">
          All Kolkata Bus &amp; Metro Routes
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Choose a tile below to clearly separate{" "}
          <strong>Official WBTC (Govt)</strong> routes from{" "}
          <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs">wbtconline.in</code>,
          other community-listed government buses, private buses, minibuses, and
          all 5 Kolkata Metro lines.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="rounded-2xl border border-[#e5e0d5] bg-white p-8 text-center text-sm font-medium text-zinc-500">
            Loading all 1,919 routes…
          </div>
        }
      >
        <RoutesDirectoryClient />
      </Suspense>
    </div>
  );
}
