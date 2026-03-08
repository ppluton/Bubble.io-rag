import { describe, expect, test } from "bun:test";
import {
  buildFallbackPrompt,
  extractAssistantText,
  getErrorStatus,
  isAuthenticationError,
  shouldTryNextFreeModel,
} from "./providers";

describe("providers - free mode helpers", () => {
  test("buildFallbackPrompt inclut instructions, historique et question", () => {
    const prompt = buildFallbackPrompt(
      "Use only the docs.",
      "How do workflows work?",
      [
        { role: "user", content: "Explain pages." },
        { role: "assistant", content: "Pages contain elements." },
      ],
    );

    expect(prompt).toContain("Use only the docs.");
    expect(prompt).toContain("User: Explain pages.");
    expect(prompt).toContain("Assistant: Pages contain elements.");
    expect(prompt).toContain("Current user question:\nHow do workflows work?");
  });

  test("extractAssistantText gère les réponses string", () => {
    expect(extractAssistantText("Bonjour")).toBe("Bonjour");
  });

  test("extractAssistantText concatène les blocs texte", () => {
    const content = [
      { type: "text", text: "Bon" },
      { type: "refusal", refusal: "ignored" },
      { type: "text", text: "jour" },
    ] as const;

    expect(extractAssistantText(content as never)).toBe("Bonjour");
  });

  test("shouldTryNextFreeModel continue sur erreurs transitoires ou incompatibles", () => {
    expect(shouldTryNextFreeModel({ status: 429 })).toBe(true);
    expect(shouldTryNextFreeModel({ status: 400 })).toBe(true);
    expect(shouldTryNextFreeModel(new Error("404 Provider returned error"))).toBe(true);
  });

  test("shouldTryNextFreeModel arrête sur erreurs définitives", () => {
    expect(shouldTryNextFreeModel({ status: 401 })).toBe(false);
    expect(shouldTryNextFreeModel(new Error("Invalid API key"))).toBe(false);
  });

  test("getErrorStatus lit status et statusCode", () => {
    expect(getErrorStatus({ status: 401 })).toBe(401);
    expect(getErrorStatus({ statusCode: 403 })).toBe(403);
    expect(getErrorStatus({})).toBeUndefined();
  });

  test("isAuthenticationError détecte les erreurs d'authentification", () => {
    expect(isAuthenticationError({ status: 401 })).toBe(true);
    expect(isAuthenticationError({ statusCode: 403 })).toBe(true);
    expect(isAuthenticationError(new Error("Unauthorized"))).toBe(true);
    expect(isAuthenticationError(new Error("Invalid API key"))).toBe(true);
    expect(isAuthenticationError({ status: 429 })).toBe(false);
  });
});
