import { KnowledgePanel } from "./knowledge-panel";
import { Settings, type SettingsData } from "./settings";
import { StatusBadges } from "./status-badges";
import { UI_CONTENT } from "./ui-content";

interface MobileInfoSheetProps {
  open: boolean;
  onClose: () => void;
  settings: SettingsData;
  onSettingsChange: (settings: SettingsData) => void;
}

export function MobileInfoSheet({
  open,
  onClose,
  settings,
  onSettingsChange,
}: MobileInfoSheetProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button
        type="button"
        aria-label="Close mobile menu"
        onClick={onClose}
        className="absolute inset-0 bg-[rgba(9,26,46,0.35)] backdrop-blur-sm"
      />

      <aside className="absolute inset-y-3 left-3 w-[min(88vw,420px)] rounded-[28px] premium-shell overflow-hidden animate-shell-in">
        <div className="flex h-full flex-col">
          <div className="border-b border-[var(--color-border)] px-5 py-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono-ui text-[11px] uppercase tracking-[0.18em] text-[var(--color-text-faint)]">
                  Mobile Menu
                </p>
                <h2 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-[#0d2b47]">
                  Bubble RAG sidebar
                </h2>
                <p className="mt-2 text-sm leading-6 text-[var(--color-text-soft)]">
                  Explanations, trust notes, and provider settings in one place.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="premium-button rounded-full border border-[var(--color-border)] bg-white/80 px-3 py-1.5 text-sm text-[var(--color-text-soft)]"
              >
                Close
              </button>
            </div>

            <div className="mt-4">
              <StatusBadges compact />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <div className="space-y-4">
              <section className="premium-card-muted rounded-[24px] p-4">
                <p className="font-mono-ui text-[11px] uppercase tracking-[0.18em] text-[var(--color-text-faint)]">
                  Snapshot
                </p>
                <p className="mt-2 text-sm leading-6 text-[var(--color-text-soft)]">
                  {UI_CONTENT.knowledgeBase}
                </p>
              </section>

              <KnowledgePanel />

              <Settings
                settings={settings}
                onSettingsChange={onSettingsChange}
                mode="inline"
              />
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
