"use client";

import { useEffect, useState } from "react";
import type { Provider, Language } from "@/lib/types";

export type { Provider, Language };

export interface SettingsData {
  provider: Provider;
  apiKey: string;
  language: Language;
}

interface SettingsProps {
  settings: SettingsData;
  onSettingsChange: (settings: SettingsData) => void;
  mode?: "inline" | "sheet";
}

const PROVIDER_LABELS: Record<Provider, string> = {
  mistral: "Mistral AI",
  openai: "OpenAI",
  claude: "Claude (Anthropic)",
};

const PROVIDER_HINTS: Record<Provider, string> = {
  mistral: "console.mistral.ai",
  openai: "platform.openai.com",
  claude: "console.anthropic.com",
};

const LANGUAGE_LABELS: Record<Language, string> = {
  auto: "Auto",
  en: "EN",
  fr: "FR",
  es: "ES",
  ru: "RU",
};

export const STORAGE_KEY = "bubble-rag-settings";

function ToggleGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Record<T, string>;
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <>
      <label className="mb-2 block text-xs font-medium uppercase tracking-[0.16em] text-[var(--color-text-faint)]">
        {label}
      </label>
      <div className="mb-4 grid grid-cols-3 gap-2">
        {(Object.keys(options) as T[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            className={`premium-button rounded-2xl px-2 py-3 text-xs font-medium ${
              value === key
                ? "bg-[linear-gradient(135deg,_var(--color-primary),_#43c6ff)] text-white shadow-[0_16px_28px_rgba(25,118,255,0.22)]"
                : "premium-card-muted text-[var(--color-text-soft)]"
            }`}
          >
            {options[key]}
          </button>
        ))}
      </div>
    </>
  );
}

function SettingsPanel({
  draft,
  setDraft,
  onSave,
  saved,
  isConfigured,
}: {
  draft: SettingsData;
  setDraft: (settings: SettingsData) => void;
  onSave: () => void;
  saved: boolean;
  isConfigured: boolean;
}) {
  return (
    <>
      <div className="mb-5">
        <p className="font-mono-ui text-[11px] uppercase tracking-[0.18em] text-[var(--color-text-faint)]">
          Configuration
        </p>
        <h3 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-[#0d2b47]">
          Model access
        </h3>
        <p className="mt-2 text-sm leading-6 text-[var(--color-text-soft)]">
          Keep the same Bubble knowledge base and change only the generation provider,
          language preference, or your local API key.
        </p>
      </div>

      <ToggleGroup
        label="Provider"
        options={PROVIDER_LABELS}
        value={draft.provider}
        onChange={(provider) => setDraft({ ...draft, provider })}
      />

      <ToggleGroup
        label="Language"
        options={LANGUAGE_LABELS}
        value={draft.language}
        onChange={(language) => setDraft({ ...draft, language })}
      />

      <label className="mb-2 block text-xs font-medium uppercase tracking-[0.16em] text-[var(--color-text-faint)]">
        API Key
      </label>
      <input
        type="password"
        value={draft.apiKey}
        onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
        placeholder={`Key from ${PROVIDER_HINTS[draft.provider]}`}
        className="soft-focus-ring w-full rounded-[20px] border border-[var(--color-border)] bg-white/80 px-4 py-3 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-faint)]"
      />

      <p className="mt-3 text-xs leading-5 text-[var(--color-text-faint)]">
        {draft.apiKey.trim()
          ? "Your key is stored only in this browser."
          : "Without a key, the app uses the free fallback mode with a limit of 10 requests per hour."}
      </p>

      <button
        onClick={onSave}
        type="button"
        className="premium-button mt-5 w-full rounded-[20px] bg-[linear-gradient(135deg,_var(--color-primary),_#43c6ff)] px-4 py-3 text-sm font-semibold text-white shadow-[0_18px_36px_rgba(25,118,255,0.24)]"
      >
        {saved
          ? "Saved"
          : isConfigured
            ? "Save configuration"
            : "Use free mode"}
      </button>
    </>
  );
}

export function Settings({
  settings,
  onSettingsChange,
  mode = "sheet",
}: SettingsProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<SettingsData>(settings);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  function handleSave() {
    onSettingsChange({ ...draft, apiKey: draft.apiKey.trim() });
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      if (mode === "sheet") setOpen(false);
    }, 1000);
  }

  const isConfigured = settings.apiKey.trim().length > 0;

  if (mode === "inline") {
    return (
      <details className="premium-card animate-shell-in rounded-[24px]">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5">
          <div>
            <p className="font-mono-ui text-[11px] uppercase tracking-[0.18em] text-[var(--color-text-faint)]">
              Configuration
            </p>
            <h3 className="mt-2 text-base font-semibold tracking-[-0.02em] text-[#103150]">
              Provider and key settings
            </h3>
          </div>
          <span className="font-mono-ui rounded-full bg-[var(--color-primary-soft)] px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-[var(--color-primary-strong)]">
            {isConfigured ? PROVIDER_LABELS[settings.provider] : "Free mode"}
          </span>
        </summary>
        <div className="px-5 pb-5">
          <SettingsPanel
            draft={draft}
            setDraft={setDraft}
            onSave={handleSave}
            saved={saved}
            isConfigured={isConfigured}
          />
        </div>
      </details>
    );
  }

  return (
    <div className="relative lg:hidden">
      <button
        onClick={() => setOpen(true)}
        type="button"
        className={`premium-button rounded-full border px-3 py-2 text-xs font-medium ${
          isConfigured
            ? "border-[var(--color-border)] bg-white/80 text-[var(--color-text-soft)]"
            : "border-[rgba(14,151,141,0.18)] bg-[rgba(14,151,141,0.1)] text-[var(--color-info)]"
        }`}
      >
        {isConfigured ? PROVIDER_LABELS[settings.provider] : "Configure"}
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-[rgba(9,26,46,0.35)] backdrop-blur-sm"
            onClick={() => setOpen(false)}
            onKeyDown={() => {}}
          />
          <div className="fixed inset-x-3 bottom-3 z-50 rounded-[28px] premium-shell max-h-[84vh] overflow-y-auto p-5">
            <div className="mx-auto mb-4 h-1.5 w-16 rounded-full bg-[rgba(19,48,78,0.12)]" />
            <SettingsPanel
              draft={draft}
              setDraft={setDraft}
              onSave={handleSave}
              saved={saved}
              isConfigured={isConfigured}
            />
          </div>
        </>
      )}
    </div>
  );
}
