"use client";

import { useMemo } from "react";
import type { Components } from "react-markdown";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { MermaidDiagram } from "./mermaid-diagram";
import { Spinner } from "./spinner";

interface MessageProps {
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
}

function makeComponents(isStreaming: boolean): Components {
  return {
    code({ className, children }) {
      const match = /language-(\w+)/.exec(className || "");
      const lang = match?.[1];
      const code = String(children).replace(/\n$/, "");

      if (lang === "mermaid") {
        if (isStreaming) {
          return (
            <div className="my-3 flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-500">
              <Spinner size="sm" color="border-blue-400" />
              Generating diagram...
            </div>
          );
        }
        return <MermaidDiagram chart={code} />;
      }

      if (lang) return <code className={className}>{children}</code>;

      return <code className="rounded bg-gray-100 px-1.5 py-0.5 text-sm">{children}</code>;
    },
    pre({ children }) {
      return <>{children}</>;
    },
  };
}

export function Message({ role, content, isStreaming = false }: MessageProps) {
  const isUser = role === "user";
  const components = useMemo(() => makeComponents(isStreaming), [isStreaming]);
  const showLoader = !isUser && isStreaming && content.trim() === "";

  return (
    <div
      className={`animate-message-in mb-4 flex sm:mb-5 ${isUser ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`${isUser ? "max-w-[88%] sm:max-w-[80%]" : "max-w-full sm:max-w-[80%]"} rounded-[22px] px-4 py-3.5 sm:rounded-[26px] sm:px-5 sm:py-4 ${
          isUser
            ? "bg-[linear-gradient(135deg,_var(--color-primary),_#43c6ff)] text-white shadow-[0_22px_44px_rgba(25,118,255,0.22)]"
            : "premium-card text-[var(--color-text)]"
        }`}
      >
        <div className="mb-2.5 flex items-center gap-2 sm:mb-3">
          <span
            className={`font-mono-ui inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] ${
              isUser
                ? "bg-white/16 text-white/85"
                : "bg-[var(--color-primary-soft)] text-[var(--color-primary-strong)]"
            }`}
          >
            {isUser ? "You" : "Assistant"}
          </span>
        </div>

        {isUser ? (
          <p className="whitespace-pre-wrap text-[15px] leading-6.5 sm:leading-7">{content}</p>
        ) : showLoader ? (
          <div className="flex items-center gap-3 text-sm text-[var(--color-text-soft)]">
            <Spinner />
            <span>Retrieving Bubble documentation chunks and generating the answer...</span>
          </div>
        ) : (
          <div className="message-body max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
              {content}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}
