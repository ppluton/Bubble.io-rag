import { UI_CONTENT } from "./ui-content";

interface StatusBadgesProps {
  compact?: boolean;
}

export function StatusBadges({ compact = false }: StatusBadgesProps) {
  const labels = ["RAG-powered answers", "Bubble docs", UI_CONTENT.snapshotShort];

  return (
    <div className={`flex flex-wrap gap-2 ${compact ? "gap-1.5" : ""}`}>
      {labels.map((label) => (
        <span
          key={label}
          className={`status-pill font-mono-ui inline-flex items-center rounded-full px-3 py-1 text-[11px] font-medium ${
            compact ? "px-2.5 py-1 text-[10px]" : ""
          }`}
        >
          {label}
        </span>
      ))}
    </div>
  );
}
