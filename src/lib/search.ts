/**
 * Shared case-insensitive & punctuation-tolerant text normalization
 * so searches like "s12", "S-12", "AC39", "dharmatala", or "ESPLANADE"
 * always match accurately.
 */
export function normalizeText(value: string): string {
  return value.toLocaleLowerCase("en-US").trim();
}

export function normalizeCompact(value: string): string {
  return normalizeText(value).replace(/[\s\-_/.,()]+/g, "");
}

export function includesCaseInsensitive(
  haystack: string | undefined | null,
  needle: string
): boolean {
  if (!haystack) return false;
  const q = normalizeText(needle);
  if (!q) return true;
  if (normalizeText(haystack).includes(q)) return true;
  const compactNeedle = normalizeCompact(q);
  if (!compactNeedle) return true;
  return normalizeCompact(haystack).includes(compactNeedle);
}
