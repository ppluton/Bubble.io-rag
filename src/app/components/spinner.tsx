interface SpinnerProps {
  size?: "sm" | "md";
  color?: string;
}

export function Spinner({
  size = "md",
  color = "border-[var(--color-primary)]",
}: SpinnerProps) {
  const dim = size === "sm" ? "h-4 w-4 border-2" : "h-5 w-5 border-2";
  return (
    <div
      className={`animate-spin rounded-full ${dim} ${color} border-t-transparent shadow-[0_0_0_1px_rgba(255,255,255,0.55)]`}
    />
  );
}
