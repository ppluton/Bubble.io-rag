import { resolve } from "node:path";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { chunkAllDocs } from "../src/lib/chunker";
import { embedBatch } from "../src/lib/embeddings";
import { saveEmbeddings, saveChunks } from "../src/lib/vector-store";

const DOCS_DIR = resolve(__dirname, "../../bubble_docs");
const DATA_DIR = resolve(__dirname, "../data");
const PROGRESS_PATH = resolve(DATA_DIR, ".progress.json");

const BATCH_SIZE = 25;
const DELAY_MS = 1100; // ~55 req/min to stay under 60 limit

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function embedWithRetry(
  batch: string[],
  maxRetries = 3,
): Promise<number[][]> {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await embedBatch(batch);
    } catch (err: unknown) {
      const isRateLimit =
        err instanceof Error && err.message.includes("429");
      if (isRateLimit && attempt < maxRetries - 1) {
        const wait = (attempt + 1) * 5000;
        console.log(`\n  Rate limited, attente ${wait / 1000}s...`);
        await sleep(wait);
      } else {
        throw err;
      }
    }
  }
  throw new Error("Max retries exceeded");
}

interface Progress {
  completedBatches: number;
  embeddings: number[][];
}

async function loadProgress(): Promise<Progress | null> {
  if (!existsSync(PROGRESS_PATH)) return null;
  const raw = await readFile(PROGRESS_PATH, "utf-8");
  return JSON.parse(raw);
}

async function saveProgress(progress: Progress): Promise<void> {
  await writeFile(PROGRESS_PATH, JSON.stringify(progress));
}

async function main() {
  console.log("=== Indexation de la documentation Bubble.io ===\n");

  console.log(`Lecture des documents depuis ${DOCS_DIR}...`);
  const chunks = await chunkAllDocs(DOCS_DIR);
  console.log(`${chunks.length} chunks generes\n`);

  if (!existsSync(DATA_DIR)) {
    await mkdir(DATA_DIR, { recursive: true });
  }

  const texts = chunks.map((c) => c.text);
  const totalBatches = Math.ceil(texts.length / BATCH_SIZE);

  // Resume from progress if available
  const progress = await loadProgress();
  const startBatch = progress?.completedBatches ?? 0;
  const allEmbeddings: number[][] = progress?.embeddings ?? [];

  if (startBatch > 0) {
    console.log(`Reprise depuis le batch ${startBatch + 1}/${totalBatches}\n`);
  }

  console.log("Generation des embeddings via Mistral API...");

  for (let i = startBatch * BATCH_SIZE; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    process.stdout.write(
      `  Batch ${batchNum}/${totalBatches} (${allEmbeddings.length} embeddings)...\r`,
    );

    const embeddings = await embedWithRetry(batch);
    allEmbeddings.push(...embeddings);

    // Save progress every 10 batches
    if (batchNum % 10 === 0) {
      await saveProgress({
        completedBatches: batchNum,
        embeddings: allEmbeddings,
      });
    }

    if (i + BATCH_SIZE < texts.length) {
      await sleep(DELAY_MS);
    }
  }

  console.log(`\n${allEmbeddings.length} embeddings generes\n`);

  console.log("Sauvegarde des embeddings et chunks...");
  await saveEmbeddings(allEmbeddings);
  await saveChunks(chunks);

  // Clean up progress file
  if (existsSync(PROGRESS_PATH)) {
    const { unlink } = await import("node:fs/promises");
    await unlink(PROGRESS_PATH);
  }

  console.log(`Donnees sauvegardees dans ${DATA_DIR}/`);
  console.log(`  - embeddings.json`);
  console.log(`  - chunks.json`);
  console.log("\nIndexation terminee !");
}

main().catch((err) => {
  console.error("Erreur:", err);
  process.exit(1);
});
