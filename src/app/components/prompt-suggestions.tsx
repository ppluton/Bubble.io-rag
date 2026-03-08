interface PromptSuggestionsProps {
  prompts: readonly string[];
  onSelect: (prompt: string) => void;
}

export function PromptSuggestions({
  prompts,
  onSelect,
}: PromptSuggestionsProps) {
  return (
    <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
      {prompts.map((prompt) => (
        <button
          key={prompt}
          type="button"
          onClick={() => onSelect(prompt)}
          className="premium-button premium-card-muted soft-focus-ring min-w-[78vw] rounded-2xl px-4 py-3 text-left text-sm leading-6 text-[var(--color-text)] sm:min-w-0"
        >
          {prompt}
        </button>
      ))}
    </div>
  );
}
