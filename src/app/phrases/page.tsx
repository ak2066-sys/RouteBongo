import { PhrasesClient } from "@/components/PhrasesClient";

export default function PhrasesPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900">
          Bengali Conductor Phrasebook
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Show these high-contrast Bengali cards directly to the bus helper or
          conductor, or tap <strong>Play Audio</strong> to hear how to say them.
        </p>
      </div>
      <PhrasesClient />
    </div>
  );
}
