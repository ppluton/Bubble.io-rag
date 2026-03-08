import type { ReactNode } from "react";
import { UI_CONTENT } from "./ui-content";

function CollapsibleSection({
  eyebrow,
  title,
  defaultOpen = false,
  className = "",
  children,
}: {
  eyebrow: string;
  title: string;
  defaultOpen?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <details
      open={defaultOpen}
      className={`premium-card animate-shell-in group rounded-[24px] ${className}`}
    >
      <summary className="flex cursor-pointer list-none items-start justify-between gap-4 p-5">
        <div>
          <p className="font-mono-ui text-[11px] uppercase tracking-[0.18em] text-[var(--color-text-faint)]">
            {eyebrow}
          </p>
          <h3 className="mt-2 text-base font-semibold tracking-[-0.02em] text-[#103150]">
            {title}
          </h3>
        </div>
        <span className="mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary-strong)] transition-transform duration-200 group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="px-5 pb-5 text-sm leading-6 text-[var(--color-text-soft)]">
        {children}
      </div>
    </details>
  );
}

export function KnowledgePanel() {
  return (
    <div className="space-y-4">
      <section className="premium-card animate-shell-in rounded-[30px] p-5">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,_rgba(25,118,255,0.95),_rgba(75,215,255,0.9))] text-lg font-semibold text-white shadow-[0_18px_35px_rgba(25,118,255,0.24)]">
          B
        </div>
        <p className="mt-4 font-mono-ui text-[11px] uppercase tracking-[0.22em] text-[var(--color-text-faint)]">
          Bubble Knowledge Assistant
        </p>
        <h1 className="mt-3 text-[1.65rem] font-semibold tracking-[-0.04em] text-[#0d2b47]">
          Premium answers over the exported Bubble docs.
        </h1>
        <p className="mt-3 text-sm leading-6 text-[var(--color-text-soft)]">
          {UI_CONTENT.subtitle}
        </p>
      </section>

      <CollapsibleSection
        eyebrow="About"
        title="How this RAG assistant works"
        defaultOpen
        className="stagger-1"
      >
        <p>{UI_CONTENT.about[0]}</p>
        <p className="mt-3">{UI_CONTENT.about[1]}</p>
      </CollapsibleSection>

      <CollapsibleSection
        eyebrow="Knowledge Base"
        title={UI_CONTENT.snapshotLabel}
        defaultOpen
        className="stagger-2"
      >
        <p>{UI_CONTENT.knowledgeBase}</p>
        <p className="mt-3">{UI_CONTENT.signals[2]}</p>
      </CollapsibleSection>

      <CollapsibleSection
        eyebrow="How To Read Answers"
        title="How to inspect grounded responses"
        className="stagger-3"
      >
        <p>{UI_CONTENT.howToRead}</p>
      </CollapsibleSection>

      <CollapsibleSection
        eyebrow="Limits"
        title="Freshness and trust notes"
        className="stagger-4"
      >
        <p>{UI_CONTENT.limits}</p>
        <ul className="mt-4 space-y-3">
          {UI_CONTENT.trustBullets.map((item) => (
            <li key={item} className="flex gap-3 text-sm leading-6 text-[var(--color-text-soft)]">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-primary)]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </CollapsibleSection>
    </div>
  );
}
