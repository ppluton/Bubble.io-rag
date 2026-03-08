import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { DocChunk, SearchResult } from "./types";

const DATA_DIR = join(process.cwd(), "data");
const EMBEDDINGS_PATH = join(DATA_DIR, "embeddings.json");
const CHUNKS_PATH = join(DATA_DIR, "chunks.json");

function normalize(vec: number[]): number[] {
  let norm = 0;
  for (let i = 0; i < vec.length; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm);
  return vec.map((v) => v / norm);
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return dot;
}

export async function saveEmbeddings(embeddings: number[][]): Promise<void> {
  const normalized = embeddings.map(normalize);
  await writeFile(EMBEDDINGS_PATH, JSON.stringify(normalized));
}

export async function saveChunks(chunks: DocChunk[]): Promise<void> {
  await writeFile(CHUNKS_PATH, JSON.stringify(chunks));
}

let cachedEmbeddings: number[][] | null = null;
let cachedChunks: DocChunk[] | null = null;

export async function loadEmbeddings(): Promise<number[][]> {
  if (cachedEmbeddings) return cachedEmbeddings;
  if (!existsSync(EMBEDDINGS_PATH)) {
    throw new Error(
      `Embeddings not found at ${EMBEDDINGS_PATH}. Run: bun run index-docs`,
    );
  }
  const raw = await readFile(EMBEDDINGS_PATH, "utf-8");
  cachedEmbeddings = JSON.parse(raw);
  return cachedEmbeddings!;
}

export async function loadChunks(): Promise<DocChunk[]> {
  if (cachedChunks) return cachedChunks;
  const raw = await readFile(CHUNKS_PATH, "utf-8");
  cachedChunks = JSON.parse(raw);
  return cachedChunks!;
}

export function search(
  embeddings: number[][],
  query: number[],
  chunks: DocChunk[],
  k = 5,
): SearchResult[] {
  const normalizedQuery = normalize(query);

  const scores = embeddings.map((emb, i) => ({
    index: i,
    score: cosineSimilarity(normalizedQuery, emb),
  }));

  scores.sort((a, b) => b.score - a.score);

  return scores.slice(0, k).map((s) => ({
    chunk: chunks[s.index],
    score: s.score,
  }));
}
