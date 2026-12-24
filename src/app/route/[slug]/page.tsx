import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { RouteDetailClient } from "@/components/RouteDetailClient";

export const instant = false;

export default async function RouteDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <Link
        href="/routes"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-zinc-600 transition hover:text-zinc-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to All Routes
      </Link>

      <Suspense
        fallback={
          <div className="rounded-3xl border border-[#e5e0d5] bg-white p-8 text-center text-sm font-medium text-zinc-500">
            Loading route details…
          </div>
        }
      >
        <RouteDetailClient slug={slug} />
      </Suspense>
    </div>
  );
}
