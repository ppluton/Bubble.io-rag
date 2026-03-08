"use client";

import { useEffect, useRef, useState } from "react";
import { Message } from "./message";
import { Sources } from "./sources";
import { ChatInput } from "./chat-input";
import { EmptyState } from "./empty-state";
import { KnowledgePanel } from "./knowledge-panel";
import { MobileInfoSheet } from "./mobile-info-sheet";
import { Settings, STORAGE_KEY, type SettingsData } from "./settings";
import { StatusBadges } from "./status-badges";
import { UI_CONTENT } from "./ui-content";

interface Source {
  title: string;
  section: string;
  source: string;
  score: number;
}

interface ChatMessageData {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
}

export function Chat() {
  const [messages, setMessages] = useState<ChatMessageData[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [settings, setSettings] = useState<SettingsData>({ provider: "mistral", apiKey: "", language: "auto" });
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [mobileInfoOpen, setMobileInfoOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as SettingsData;
        setSettings(parsed);
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setSettingsLoaded(true);
  }, []);

  useEffect(() => {
    if (!settingsLoaded) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [settings, settingsLoaded]);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    const frame = requestAnimationFrame(() => {
      node.scrollTop = node.scrollHeight;
    });
    return () => cancelAnimationFrame(frame);
  }, [messages]);

  function handleSettingsChange(nextSettings: SettingsData) {
    setSettings(nextSettings);
  }

  async function handleSend(message: string) {
    if (!settings) return;

    const userMessage: ChatMessageData = { role: "user", content: message };
    const newMessages = [...messages, userMessage];
    setMessages([...newMessages, { role: "assistant", content: "" }]);
    setIsStreaming(true);

    try {
      const history = newMessages
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          history: history.slice(0, -1),
          provider: settings.provider,
          apiKey: settings.apiKey,
          language: settings.language ?? "auto",
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No reader");

      const decoder = new TextDecoder();
      let assistantContent = "";
      let sources: Source[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value, { stream: true });
        const lines = text.split("\n");

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6);
          if (data === "[DONE]") continue;

          try {
            const parsed = JSON.parse(data);
            if (parsed.type === "token") {
              assistantContent += parsed.content;
              setMessages([
                ...newMessages,
                { role: "assistant", content: assistantContent },
              ]);
            } else if (parsed.type === "sources") {
              sources = parsed.sources;
            } else if (parsed.type === "error") {
              throw new Error(parsed.content);
            }
          } catch (e) {
            if (e instanceof Error && e.message !== "Unexpected end of JSON input") {
              throw e;
            }
          }
        }
      }

      setMessages([
        ...newMessages,
        { role: "assistant", content: assistantContent, sources },
      ]);
    } catch (err) {
      setMessages([
        ...newMessages,
        {
          role: "assistant",
          content: `Erreur: ${err instanceof Error ? err.message : "Erreur inconnue"}`,
        },
      ]);
    } finally {
      setIsStreaming(false);
    }
  }

  function handleReset() {
    setMessages([]);
  }

  const isReady = true;
  const hasMessages = messages.length > 0;

  return (
    <div className="app-shell min-h-screen lg:h-screen lg:overflow-hidden">
      <div className="mx-auto flex min-h-screen max-w-[1600px] gap-4 px-3 py-3 sm:px-5 sm:py-5 lg:h-screen lg:max-h-screen lg:px-7">
        <aside className="hidden w-[380px] shrink-0 lg:block lg:h-[calc(100vh-2.5rem)]">
          <div className="sticky top-5 flex h-[calc(100vh-2.5rem)] flex-col gap-4 overflow-hidden">
            <div className="min-h-0 flex-1 overflow-y-auto pr-2 [scrollbar-gutter:stable]">
              <KnowledgePanel />
            </div>
            <Settings
              settings={settings}
              onSettingsChange={handleSettingsChange}
              mode="inline"
            />
          </div>
        </aside>

        <main className="premium-shell animate-shell-in flex min-h-[calc(100vh-1.5rem)] flex-1 flex-col overflow-hidden rounded-[26px] sm:rounded-[32px] lg:h-[calc(100vh-2.5rem)] lg:min-h-0">
          <header className="border-b border-[var(--color-border)] px-4 py-3.5 sm:px-6 sm:py-4 lg:px-8">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-ui inline-flex rounded-full bg-[var(--color-primary-soft)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-primary-strong)]">
                    Bubble RAG
                  </span>
                  {hasMessages && <StatusBadges compact />}
                </div>
                <h1 className="mt-3 text-2xl font-semibold tracking-[-0.04em] text-[#0d2b47] sm:text-[2rem]">
                  {UI_CONTENT.productName}
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--color-text-soft)]">
                  {hasMessages
                    ? UI_CONTENT.snapshotLabel
                    : UI_CONTENT.subtitle}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobileInfoOpen(true)}
                  className="premium-button inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--color-border)] bg-white/80 text-[var(--color-text-soft)] lg:hidden"
                  aria-label="Open mobile menu"
                >
                  <span className="flex flex-col gap-1">
                    <span className="block h-0.5 w-4 rounded-full bg-current" />
                    <span className="block h-0.5 w-4 rounded-full bg-current" />
                    <span className="block h-0.5 w-4 rounded-full bg-current" />
                  </span>
                </button>
                {hasMessages && (
                  <button
                    onClick={handleReset}
                    type="button"
                    className="premium-button rounded-full border border-[var(--color-border)] bg-white/80 px-3 py-2 text-xs font-medium text-[var(--color-text-soft)]"
                  >
                    New chat
                  </button>
                )}
                <div className="hidden lg:block">
                  <Settings
                    settings={settings}
                    onSettingsChange={handleSettingsChange}
                    mode="sheet"
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 lg:hidden">
              <StatusBadges compact />
            </div>
          </header>

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
            <div className="mx-auto flex w-full max-w-[860px] flex-col gap-5">
              {!hasMessages && <EmptyState onSelectPrompt={handleSend} />}

              {messages.map((msg, i) => (
                <div key={`msg-${i}-${msg.role}`}>
                  <Message
                    role={msg.role}
                    content={msg.content}
                    isStreaming={isStreaming && i === messages.length - 1}
                  />
                  {msg.sources && msg.sources.length > 0 && (
                    <Sources sources={msg.sources} />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-[var(--color-border)] bg-white/55 px-3 py-3 backdrop-blur-md sm:px-6 sm:py-4 lg:px-8 [padding-bottom:max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="mx-auto w-full max-w-[860px]">
              <ChatInput onSend={handleSend} disabled={isStreaming || !isReady} />
            </div>
          </div>
        </main>
      </div>

      <MobileInfoSheet
        open={mobileInfoOpen}
        onClose={() => setMobileInfoOpen(false)}
        settings={settings}
        onSettingsChange={handleSettingsChange}
      />
    </div>
  );
}
