import { Mistral } from "@mistralai/mistralai";

const client = new Mistral({ apiKey: process.env.MISTRAL_API_KEY });

export async function embedBatch(texts: string[]): Promise<number[][]> {
  const response = await client.embeddings.create({
    model: "mistral-embed",
    inputs: texts,
  });

  const results: number[][] = [];
  for (const item of response.data) {
    const embedding = item.embedding;
    if (!embedding) continue;
    results.push(Array.from(embedding));
  }
  return results;
}

export async function embedQuery(text: string): Promise<number[]> {
  const results = await embedBatch([text]);
  return results[0];
}
