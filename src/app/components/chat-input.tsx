"use client";

import { useState, useRef, type KeyboardEvent } from "react";

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled: boolean;
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function handleSubmit() {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }

  function handleInput() {
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
    }
  }

  return (
    <div className="premium-card rounded-[24px] p-2.5 sm:rounded-[28px] sm:p-4">
      <div className="rounded-[22px] border border-[var(--color-border)] bg-white/80 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] sm:p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <p className="font-mono-ui text-[10px] uppercase tracking-[0.18em] text-[var(--color-text-faint)]">
              Ask Bubble
            </p>
            <p className="mt-1 text-xs text-[var(--color-text-soft)] sm:text-sm">
              Grounded in the March 8, 2026 snapshot
            </p>
          </div>
          <span className="hidden rounded-full bg-[var(--color-primary-soft)] px-3 py-1 text-[11px] font-medium text-[var(--color-primary-strong)] sm:inline-flex">
            RAG ready
          </span>
        </div>

        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onInput={handleInput}
          placeholder="Ask about workflows, privacy rules, data types, plugins..."
          disabled={disabled}
          rows={1}
          className="soft-focus-ring min-h-[88px] w-full resize-none rounded-[18px] border border-[var(--color-border)] bg-[linear-gradient(180deg,_rgba(246,250,255,0.95),_rgba(255,255,255,0.9))] px-4 py-3.5 text-[15px] leading-6 text-[var(--color-text)] placeholder:text-[var(--color-text-faint)] disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-[64px] sm:text-sm"
        />

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--color-text-faint)]">
            <span className="rounded-full border border-[var(--color-border)] bg-white/70 px-2.5 py-1">
              Snapshot: Mar 8, 2026
            </span>
            <span className="sm:hidden">Enter sends</span>
            <span className="hidden sm:inline">Enter sends, Shift+Enter adds a line</span>
          </div>

          <button
            onClick={handleSubmit}
            disabled={disabled || !value.trim()}
            type="button"
            className="premium-button flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-[18px] bg-[linear-gradient(135deg,_var(--color-primary),_#43c6ff)] px-5 text-sm font-semibold text-white shadow-[0_18px_36px_rgba(25,118,255,0.28)] disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0 sm:h-12 sm:w-auto sm:min-w-[132px]"
          >
            <span>Send</span>
            <span aria-hidden="true" className="text-base leading-none">
              ↑
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
