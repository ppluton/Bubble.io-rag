import { Mistral } from "@mistralai/mistralai";
import type { SearchResult } from "./types";

const client = new Mistral({ apiKey: process.env.MISTRAL_API_KEY });

const SYSTEM_PROMPT = `Tu es un assistant expert en Bubble.io. Tu reponds aux questions en te basant uniquement sur la documentation fournie dans le contexte ci-dessous.

Regles :
- Reponds en francais sauf si l'utilisateur ecrit en anglais
- Si tu ne trouves pas l'information dans le contexte, dis-le clairement
- Cite les sections pertinentes quand c'est utile
- Sois concis et precis`;

function buildContextPrompt(results: SearchResult[]): string {
  const contextBlocks = results
    .map(
      (r, i) =>
        `--- Source ${i + 1}: ${r.chunk.metadata.title} > ${r.chunk.metadata.section} ---\n${r.chunk.text}`,
    )
    .join("\n\n");

  return `${SYSTEM_PROMPT}\n\nContexte de la documentation Bubble.io :\n\n${contextBlocks}`;
}

export async function* streamChat(
  question: string,
  results: SearchResult[],
  history: Array<{ role: "user" | "assistant"; content: string }>,
): AsyncGenerator<string> {
  const systemPrompt = buildContextPrompt(results);

  const messages = [
    { role: "system" as const, content: systemPrompt },
    ...history.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
    { role: "user" as const, content: question },
  ];

  const stream = await client.chat.stream({
    model: "mistral-small-latest",
    messages,
  });

  for await (const event of stream) {
    const delta = event.data.choices[0]?.delta?.content;
    if (typeof delta === "string") {
      yield delta;
    }
  }
}
