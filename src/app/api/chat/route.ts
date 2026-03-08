import { NextRequest } from "next/server";
import { embedQuery } from "@/lib/embeddings";
import { loadEmbeddings, loadChunks, search } from "@/lib/vector-store";
import {
  isAuthenticationError,
  streamChat,
  streamFallback,
  type Provider,
} from "@/lib/providers";
import { checkRateLimit } from "@/lib/rate-limiter";

export const dynamic = "force-dynamic";

const VALID_PROVIDERS = new Set(["mistral", "openai", "claude"]);

function getClientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
}

export async function POST(req: NextRequest) {
  const { message, history = [], provider, apiKey, language = "auto" } = await req.json();
  const normalizedApiKey = typeof apiKey === "string" ? apiKey.trim() : "";

  if (!message || typeof message !== "string") {
    return Response.json({ error: "message is required" }, { status: 400 });
  }

  const isFallback = normalizedApiKey === "";

  if (!isFallback && (!provider || !VALID_PROVIDERS.has(provider))) {
    return Response.json(
      { error: "provider must be one of: mistral, openai, claude" },
      { status: 400 },
    );
  }

  if (isFallback) {
    const ip = getClientIp(req);
    const { allowed, remaining } = checkRateLimit(ip);
    if (!allowed) {
      return Response.json(
        { error: "Limite atteinte (10 req/h en mode gratuit). Ajoute ta clé API pour continuer." },
        { status: 429 },
      );
    }
    // remaining disponible pour headers si besoin
    void remaining;
  }

  const [embeddings, chunks] = await Promise.all([
    loadEmbeddings(),
    loadChunks(),
  ]);
  const queryEmbedding = await embedQuery(message);
  const results = search(embeddings, queryEmbedding, chunks, 5);

  const sources = results.map((r) => ({
    title: r.chunk.metadata.title,
    section: r.chunk.metadata.section,
    source: r.chunk.metadata.source,
    score: r.score,
  }));

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const generator = isFallback
          ? streamFallback(message, results, history, language)
          : streamChat(
              { provider: provider as Provider, apiKey: normalizedApiKey },
              message,
              results,
              history,
              language,
            );

        for await (const token of generator) {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ type: "token", content: token })}\n\n`,
            ),
          );
        }
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ type: "sources", sources })}\n\n`,
          ),
        );
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch (err) {
        if (!isFallback && isAuthenticationError(err) && process.env.OPENROUTER_API_KEY) {
          try {
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  type: "token",
                  content:
                    "Configured provider key was rejected, so the app switched to the free fallback mode.\n\n",
                })}\n\n`,
              ),
            );

            for await (const token of streamFallback(message, results, history, language)) {
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({ type: "token", content: token })}\n\n`,
                ),
              );
            }

            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({ type: "sources", sources })}\n\n`,
              ),
            );
            controller.enqueue(encoder.encode("data: [DONE]\n\n"));
            controller.close();
            return;
          } catch (fallbackErr) {
            err = fallbackErr;
          }
        }

        const msg = String(err);
        const content = msg.includes("429")
          ? "Le modèle gratuit est temporairement surchargé. Réessaie dans quelques secondes, ou ajoute ta clé API pour un accès prioritaire."
          : isAuthenticationError(err)
            ? "Authentication failed for the configured provider key. Check that the selected provider matches the key, and try pasting the key again without extra spaces."
          : msg;
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ type: "error", content })}\n\n`,
          ),
        );
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
