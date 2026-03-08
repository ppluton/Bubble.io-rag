"use client";

interface Source {
  title: string;
  section: string;
  source: string;
  score: number;
}

interface SourcesProps {
  sources: Source[];
}

export function Sources({ sources }: SourcesProps) {
  if (sources.length === 0) return null;

  return (
    <div className="mb-6 ml-1 sm:ml-2">
      <p className="mb-3 font-mono-ui text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-text-faint)]">
        Sources
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {sources.map((s, i) => (
          <a
            key={`${s.source}-${s.section}-${i}`}
            href={s.source}
            target="_blank"
            rel="noopener noreferrer"
            className="premium-button premium-card-muted flex min-h-[96px] flex-col items-start justify-between rounded-[22px] p-4 text-left"
          >
            <div>
              <span className="text-sm font-semibold text-[#113152]">{s.title}</span>
              <p className="mt-1 text-sm leading-6 text-[var(--color-text-soft)]">
                {s.section}
              </p>
            </div>
            <span className="font-mono-ui text-[11px] uppercase tracking-[0.14em] text-[var(--color-primary-strong)]">
              Open source
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}
