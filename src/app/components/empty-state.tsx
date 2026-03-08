import { PromptSuggestions } from "./prompt-suggestions";
import { StatusBadges } from "./status-badges";
import { UI_CONTENT } from "./ui-content";

interface EmptyStateProps {
  onSelectPrompt: (prompt: string) => void;
}

export function EmptyState({ onSelectPrompt }: EmptyStateProps) {
  return (
    <>
      <section className="premium-card animate-shell-in rounded-[22px] p-4 lg:hidden">
        <div className="flex flex-col gap-4">
          <div>
            <span className="font-mono-ui inline-flex rounded-full bg-[var(--color-primary-soft)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--color-primary-strong)]">
              Bubble RAG
            </span>
            <h2 className="mt-3 text-[1.35rem] font-semibold leading-[1.12] tracking-[-0.04em] text-[#0d2b47]">
              Ask the Bubble docs in plain English.
            </h2>
            <p className="mt-2 text-sm leading-6 text-[var(--color-text-soft)]">
              Answers are grounded in exported Bubble documentation and tied to the
              March 8, 2026 snapshot.
            </p>
          </div>

          <div className="premium-card-muted rounded-[18px] p-3.5">
            <p className="font-mono-ui text-[10px] uppercase tracking-[0.16em] text-[var(--color-text-faint)]">
              Try asking
            </p>
            <p className="mt-2 text-sm leading-6 text-[var(--color-text-soft)]">
              Workflows, privacy rules, data modeling, plugins, backend flows, or
              how Bubble concepts fit together.
            </p>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-text-faint)]">
                Suggested prompts
              </h3>
              <span className="font-mono-ui text-[10px] text-[var(--color-text-faint)]">
                Tap to insert
              </span>
            </div>
            <PromptSuggestions
              prompts={UI_CONTENT.promptSuggestions}
              onSelect={onSelectPrompt}
            />
          </div>
        </div>
      </section>

      <section className="relative hidden overflow-hidden rounded-[28px] premium-card px-7 py-8 lg:block">
        <div className="hero-orb right-[-2rem] top-[-3rem] h-36 w-36 bg-[radial-gradient(circle,_rgba(75,215,255,0.35),_transparent_68%)]" />
        <div className="hero-orb bottom-[-4rem] left-[20%] h-40 w-40 bg-[radial-gradient(circle,_rgba(25,118,255,0.18),_transparent_72%)]" />

        <div className="relative flex flex-col gap-6">
          <div className="animate-shell-in">
            <StatusBadges />
          </div>

          <div className="animate-shell-in stagger-1">
            <span className="font-mono-ui inline-flex rounded-full bg-[var(--color-primary-soft)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-primary-strong)]">
              Source-grounded Bubble RAG
            </span>
            <h2 className="mt-4 max-w-3xl text-[2.8rem] font-semibold leading-[1.02] tracking-[-0.04em] text-[#0d2b47]">
              Ask Bubble questions with answers grounded in exported documentation.
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-7 text-[var(--color-text-soft)]">
              {UI_CONTENT.subtitle} Documentation was exported, analyzed, and chunked
              before indexing, with a fixed snapshot date of March 8, 2026.
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {UI_CONTENT.featureCards.map((card, index) => (
              <article
                key={card.title}
                className={`premium-card-muted animate-shell-in rounded-[24px] p-4 stagger-${Math.min(index + 2, 4)}`}
              >
                <h3 className="text-base font-semibold text-[#123254]">{card.title}</h3>
                <p className="mt-2 text-sm leading-6 text-[var(--color-text-soft)]">
                  {card.description}
                </p>
              </article>
            ))}
          </div>

          <div className="animate-shell-in stagger-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--color-text-faint)]">
                Suggested prompts
              </h3>
              <span className="font-mono-ui text-[11px] text-[var(--color-text-faint)]">
                Press Enter to send
              </span>
            </div>
            <PromptSuggestions
              prompts={UI_CONTENT.promptSuggestions}
              onSelect={onSelectPrompt}
            />
          </div>
        </div>
      </section>
    </>
  );
}
