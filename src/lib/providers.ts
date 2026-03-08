import { Mistral } from "@mistralai/mistralai";
import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import type { SearchResult, Provider, Language } from "./types";

export type { Provider, Language };

interface ProviderConfig {
  provider: Provider;
  apiKey: string;
  model?: string;
}

const LANGUAGE_INSTRUCTIONS: Record<Language, string> = {
  en: "Always respond in English.",
  fr: "Always respond in French.",
  es: "Always respond in Spanish.",
  ru: "Always respond in Russian.",
  auto: "Respond in the same language the user writes in. Default to English if unclear.",
};

const SYSTEM_PROMPT = `You are an expert assistant on Bubble.io. You answer questions based only on the documentation provided in the context below.

Rules:
- If you cannot find the information in the context, say so clearly
- Cite relevant sections when useful
- Be concise and precise
- When a concept is complex or involves relationships between elements, generate a Mermaid diagram in a \`\`\`mermaid block to illustrate it visually
- Use varied diagram types depending on what fits best: flowchart TD, sequenceDiagram, mindmap, etc.
- Add colors with classDef and class assignments to make diagrams clear and beautiful
- Propose a diagram when the user asks for an explanation of architecture, flow, process, or relationships between elements

Mermaid syntax rules (STRICT — invalid syntax will break rendering):
- Always start with the diagram type keyword on its own line: \`flowchart TD\`, \`sequenceDiagram\`, \`mindmap\`, etc.
- flowchart: use \`-->\` for arrows, \`---\` for lines, node IDs must be alphanumeric with no spaces (use quotes for labels with spaces: \`A["My Label"]\`)
- classDef example: \`classDef blue fill:#3b82f6,stroke:#2563eb,color:#fff\` then assign with \`class NodeA,NodeB blue\`
- mindmap: indent child nodes under their parent with spaces, no arrows
- sequenceDiagram: use \`participant\`, \`->>\`, \`-->>\` etc.
- Never use markdown inside node labels; keep labels simple
- Always close the diagram after the last node/edge (no trailing content)

Example of a valid styled flowchart:
\`\`\`mermaid
flowchart TD
    A["Page"] --> B["Group 1"]
    A --> C["Group 2"]
    B --> D["Input"]
    B --> E["Button"]
    C --> F["Repeating Group"]
    classDef blue fill:#3b82f6,stroke:#2563eb,color:#fff
    classDef purple fill:#8b5cf6,stroke:#7c3aed,color:#fff
    classDef gray fill:#f1f5f9,stroke:#94a3b8,color:#334155
    class A blue
    class B,C purple
    class D,E,F gray
\`\`\`
`;

function buildSystemPrompt(results: SearchResult[], language: Language): string {
  const contextBlocks = results
    .map(
      (r, i) =>
        `--- Source ${i + 1}: ${r.chunk.metadata.title} > ${r.chunk.metadata.section} ---\n${r.chunk.text}`,
    )
    .join("\n\n");

  const langInstruction = LANGUAGE_INSTRUCTIONS[language];

  return `${SYSTEM_PROMPT}\n\nLanguage: ${langInstruction}\n\nBubble.io documentation context:\n\n${contextBlocks}`;
}

export const FREE_MODELS = [
  "google/gemma-3n-e2b-it:free",
  "google/gemma-3n-e4b-it:free",
  "google/gemma-3-4b-it:free",
  "google/gemma-3-12b-it:free",
  "google/gemma-3-27b-it:free",
  "mistralai/mistral-small-3.1-24b-instruct:free",
  "meta-llama/llama-3.3-70b-instruct:free",
] as const;

const DEFAULT_MODELS: Record<Provider, string> = {
  mistral: "mistral-small-latest",
  openai: "gpt-4o-mini",
  claude: "claude-sonnet-4-20250514",
};

export async function* streamChat(
  config: ProviderConfig,
  question: string,
  results: SearchResult[],
  history: Array<{ role: "user" | "assistant"; content: string }>,
  language: Language = "auto",
): AsyncGenerator<string> {
  const systemPrompt = buildSystemPrompt(results, language);
  const model = config.model || DEFAULT_MODELS[config.provider];

  switch (config.provider) {
    case "mistral":
      yield* streamMistral(config.apiKey, model, systemPrompt, question, history);
      break;
    case "openai":
      yield* streamOpenAI(config.apiKey, model, systemPrompt, question, history);
      break;
    case "claude":
      yield* streamClaude(config.apiKey, model, systemPrompt, question, history);
      break;
  }
}

async function* streamMistral(
  apiKey: string,
  model: string,
  systemPrompt: string,
  question: string,
  history: Array<{ role: "user" | "assistant"; content: string }>,
): AsyncGenerator<string> {
  const client = new Mistral({ apiKey });

  const messages = [
    { role: "system" as const, content: systemPrompt },
    ...history.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
    { role: "user" as const, content: question },
  ];

  const stream = await client.chat.stream({ model, messages });

  for await (const event of stream) {
    const delta = event.data.choices[0]?.delta?.content;
    if (typeof delta === "string") {
      yield delta;
    }
  }
}

async function* streamOpenAI(
  apiKey: string,
  model: string,
  systemPrompt: string,
  question: string,
  history: Array<{ role: "user" | "assistant"; content: string }>,
): AsyncGenerator<string> {
  const client = new OpenAI({ apiKey });

  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt },
    ...history.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
    { role: "user", content: question },
  ];

  const stream = await client.chat.completions.create({
    model,
    messages,
    stream: true,
  });

  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content;
    if (delta) {
      yield delta;
    }
  }
}

export async function* streamFallback(
  question: string,
  results: SearchResult[],
  history: Array<{ role: "user" | "assistant"; content: string }>,
  language: Language = "auto",
): AsyncGenerator<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OpenRouter non configuré");

  const client = new OpenAI({
    apiKey,
    baseURL: "https://openrouter.ai/api/v1",
    defaultHeaders: {
      "HTTP-Referer": "https://bubble-doc.app",
      "X-Title": "Bubble.io Doc Chat",
    },
  });

  const systemPrompt = buildSystemPrompt(results, language);
  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: "user", content: buildFallbackPrompt(systemPrompt, question, history) },
  ];

  let lastError: unknown;
  for (const model of FREE_MODELS) {
    try {
      const stream = await client.chat.completions.create({
        model,
        messages,
        stream: true,
      });

      let hasContent = false;
      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content;
        if (typeof delta === "string" && delta.length > 0) {
          hasContent = true;
          yield delta;
        }
      }

      if (!hasContent) {
        throw new Error(`Réponse vide du modèle gratuit: ${model}`);
      }
      return;
    } catch (err) {
      lastError = err;
      if (!shouldTryNextFreeModel(err)) throw err;
    }
  }
  throw lastError;
}

export function buildFallbackPrompt(
  systemPrompt: string,
  question: string,
  history: Array<{ role: "user" | "assistant"; content: string }>,
): string {
  const historyBlock = history.length
    ? history.map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`).join("\n\n")
    : "No previous conversation.";

  return [
    "Follow these instructions and answer the final user question.",
    "",
    "Instructions and documentation context:",
    systemPrompt,
    "",
    "Conversation history:",
    historyBlock,
    "",
    "Current user question:",
    question,
  ].join("\n");
}

export function extractAssistantText(
  content: unknown,
): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";

  return content
    .map((part) =>
      typeof part === "object" && part !== null && "type" in part && part.type === "text" && "text" in part
        ? String(part.text)
        : "",
    )
    .join("")
    .trim();
}

export function shouldTryNextFreeModel(err: unknown): boolean {
  const status = getErrorStatus(err);

  if (status !== undefined && [400, 404, 408, 409, 429, 500, 502, 503, 504].includes(status)) {
    return true;
  }

  const msg = String(err);
  return /(400|404|408|409|429|500|502|503|504)/.test(msg);
}

export function getErrorStatus(err: unknown): number | undefined {
  if (typeof err !== "object" || err === null) return undefined;
  if ("status" in err && typeof err.status === "number") return err.status;
  if ("statusCode" in err && typeof err.statusCode === "number") return err.statusCode;
  return undefined;
}

export function isAuthenticationError(err: unknown): boolean {
  const status = getErrorStatus(err);
  if (status === 401 || status === 403) return true;

  const msg = String(err).toLowerCase();
  return (
    msg.includes("unauthorized") ||
    msg.includes("invalid api key") ||
    msg.includes("incorrect api key") ||
    msg.includes("authentication") ||
    msg.includes("forbidden")
  );
}

async function* streamClaude(
  apiKey: string,
  model: string,
  systemPrompt: string,
  question: string,
  history: Array<{ role: "user" | "assistant"; content: string }>,
): AsyncGenerator<string> {
  const client = new Anthropic({ apiKey });

  const messages: Anthropic.MessageParam[] = [
    ...history.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
    { role: "user", content: question },
  ];

  const stream = client.messages.stream({
    model,
    system: systemPrompt,
    messages,
    max_tokens: 4096,
  });

  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      yield event.delta.text;
    }
  }
}
