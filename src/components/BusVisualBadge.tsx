interface BusVisualBadgeProps {
  busNumber: string;
  bodyColorHex: string;
  stripeColorHex: string;
  size?: "sm" | "md" | "lg";
}

export function BusVisualBadge({
  busNumber,
  bodyColorHex,
  stripeColorHex,
  size = "md",
}: BusVisualBadgeProps) {
  const sizes = {
    sm: "min-w-14 px-2.5 py-1 text-sm",
    md: "min-w-16 px-3 py-1.5 text-base",
    lg: "min-w-22 px-4 py-2 text-2xl",
  };

  return (
    <span
      className={`inline-flex flex-col items-center justify-center overflow-hidden rounded-xl border border-zinc-900/15 font-mono font-extrabold tracking-tight text-white shadow-sm ${sizes[size]}`}
      style={{ backgroundColor: bodyColorHex }}
      aria-label={`Bus number ${busNumber}`}
    >
      <span className="leading-none">{busNumber}</span>
      <span
        className="mt-1 h-1 w-full rounded-full opacity-95"
        style={{ backgroundColor: stripeColorHex }}
      />
    </span>
  );
}
