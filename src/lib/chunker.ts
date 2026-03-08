import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import type { DocChunk } from "./types";

interface Frontmatter {
  title: string;
  source: string;
}

function parseFrontmatter(content: string): {
  frontmatter: Frontmatter;
  body: string;
} {
  const match = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) {
    return {
      frontmatter: { title: "Untitled", source: "" },
      body: content,
    };
  }

  const raw = match[1];
  const body = match[2];

  const title =
    raw.match(/^title:\s*"(.+)"$/m)?.[1] ??
    raw.match(/^title:\s*(.+)$/m)?.[1] ??
    "Untitled";
  const source =
    raw.match(/^source:\s*"(.+)"$/m)?.[1] ??
    raw.match(/^source:\s*(.+)$/m)?.[1] ??
    "";

  return { frontmatter: { title, source }, body };
}

interface Section {
  heading: string;
  content: string;
}

function splitByHeadings(body: string): Section[] {
  const lines = body.split("\n");
  const sections: Section[] = [];
  let currentHeading = "";
  let currentLines: string[] = [];

  for (const line of lines) {
    const headingMatch = line.match(/^(#{2,4})\s+(.+)$/);
    if (headingMatch) {
      if (currentLines.length > 0) {
        const content = currentLines.join("\n").trim();
        if (content.length > 0) {
          sections.push({ heading: currentHeading, content });
        }
      }
      currentHeading = headingMatch[2].replace(/\*\*/g, "").trim();
      currentLines = [];
    } else {
      currentLines.push(line);
    }
  }

  if (currentLines.length > 0) {
    const content = currentLines.join("\n").trim();
    if (content.length > 0) {
      sections.push({ heading: currentHeading, content });
    }
  }

  return sections;
}

const MAX_CHUNK_CHARS = 3000;

function splitLongSection(section: Section): Section[] {
  if (section.content.length <= MAX_CHUNK_CHARS) return [section];

  const paragraphs = section.content.split(/\n\n+/);
  const result: Section[] = [];
  let current = "";
  let partIndex = 1;

  for (const para of paragraphs) {
    if (current.length + para.length > MAX_CHUNK_CHARS && current.length > 0) {
      result.push({
        heading: `${section.heading} (part ${partIndex})`,
        content: current.trim(),
      });
      partIndex++;
      current = para;
    } else {
      current += (current ? "\n\n" : "") + para;
    }
  }

  if (current.trim().length > 0) {
    result.push({
      heading:
        partIndex > 1
          ? `${section.heading} (part ${partIndex})`
          : section.heading,
      content: current.trim(),
    });
  }

  return result;
}

async function* walkMarkdownFiles(dir: string): AsyncGenerator<string> {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      yield* walkMarkdownFiles(fullPath);
    } else if (
      entry.name.endsWith(".md") &&
      entry.name !== "_INDEX.md"
    ) {
      yield fullPath;
    }
  }
}

export async function chunkAllDocs(docsDir: string): Promise<DocChunk[]> {
  const chunks: DocChunk[] = [];
  let id = 0;

  for await (const filePath of walkMarkdownFiles(docsDir)) {
    const raw = await readFile(filePath, "utf-8");
    const { frontmatter, body } = parseFrontmatter(raw);

    if (body.trim().length < 50) continue;

    const sections = splitByHeadings(body);

    for (const section of sections) {
      const subSections = splitLongSection(section);

      for (const sub of subSections) {
        if (sub.content.trim().length < 30) continue;

        const sectionLabel = sub.heading || "Introduction";
        const text = `Document: ${frontmatter.title}\nSection: ${sectionLabel}\n\n${sub.content}`;

        chunks.push({
          id: id++,
          text,
          metadata: {
            title: frontmatter.title,
            source: frontmatter.source,
            section: sectionLabel,
            filePath: relative(docsDir, filePath),
          },
        });
      }
    }
  }

  return chunks;
}
