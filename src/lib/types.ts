export type Provider = "mistral" | "openai" | "claude";
export type Language = "en" | "fr" | "es" | "ru" | "auto";

export interface DocChunk {
  id: number;
  text: string;
  metadata: {
    title: string;
    source: string;
    section: string;
    filePath: string;
  };
}

export interface SearchResult {
  chunk: DocChunk;
  score: number;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  sources?: SearchResult[];
}
