import { StopsDirectoryClient } from "@/components/StopsDirectoryClient";

export default function StopsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900">
          All Kolkata Stops &amp; Interactive Map
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Explore all 1,984 unique Kolkata stops across official WBTC &amp; local
          routes, 416 mapped coordinates, local aliases (like{" "}
          <strong>Dharmatala → Esplanade</strong>), and approx walking distances
          to the nearest Metro station.
        </p>
      </div>
      <StopsDirectoryClient />
    </div>
  );
}
