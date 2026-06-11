import fs from "fs/promises";
import path from "path";
import { PATHS } from "../storage/paths";
import type { KnowledgeBaseEntry } from "../types";
import { logger } from "../utils/logger";
import { ensureDataDirectories } from "../storage/file-store";

// Basic english stop words to filter out from queries
const STOP_WORDS = new Set([
  "a", "about", "above", "after", "again", "against", "all", "am", "an", "and", "any", "are", "arent", "as", "at",
  "be", "because", "been", "before", "being", "below", "between", "both", "but", "by", "cant", "cannot", "could",
  "couldnt", "did", "didnt", "do", "does", "doesnt", "doing", "dont", "down", "during", "each", "few", "for", "from",
  "further", "had", "hadnt", "has", "hasnt", "have", "havent", "having", "he", "hed", "hell", "hes", "her", "here",
  "heres", "hers", "herself", "him", "himself", "his", "how", "hows", "i", "id", "ill", "im", "ive", "if", "in",
  "into", "is", "isnt", "it", "its", "itself", "lets", "me", "more", "most", "mustnt", "my", "myself", "no", "nor",
  "not", "of", "off", "on", "once", "only", "or", "other", "ought", "our", "ours", "ourselves", "out", "over", "own",
  "same", "shant", "she", "shed", "shell", "shes", "should", "shouldnt", "so", "some", "such", "than", "that",
  "thats", "the", "their", "theirs", "them", "themselves", "then", "there", "theres", "these", "they", "theyd",
  "theyll", "theyre", "theyve", "this", "those", "through", "to", "too", "under", "until", "up", "very", "was",
  "wasnt", "we", "wed", "well", "were", "weve", "werent", "what", "whats", "when", "whens", "where", "wheres",
  "which", "while", "who", "whos", "whom", "why", "whys", "with", "wont", "would", "wouldnt", "you", "youd",
  "youll", "youre", "youve", "your", "yours", "yourself", "yourselves"
]);

// ─── KB CRUD Operations ────────────────────────────────────────────────────────

export async function saveKBEntry(entry: KnowledgeBaseEntry): Promise<void> {
  await ensureDataDirectories();
  const filePath = path.join(PATHS.kb, `${entry.id}.json`);
  await fs.writeFile(filePath, JSON.stringify(entry, null, 2), "utf-8");
}

export async function getKBEntry(id: string): Promise<KnowledgeBaseEntry | null> {
  try {
    const filePath = path.join(PATHS.kb, `${id}.json`);
    const raw = await fs.readFile(filePath, "utf-8");
    return JSON.parse(raw) as KnowledgeBaseEntry;
  } catch {
    return null;
  }
}

export async function listKBEntries(): Promise<KnowledgeBaseEntry[]> {
  await ensureDataDirectories();
  try {
    const files = await fs.readdir(PATHS.kb);
    const jsonFiles = files.filter((f) => f.endsWith(".json"));
    const entries = await Promise.all(
      jsonFiles.map(async (file) => {
        const raw = await fs.readFile(path.join(PATHS.kb, file), "utf-8");
        return JSON.parse(raw) as KnowledgeBaseEntry;
      })
    );
    return entries.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  } catch {
    return [];
  }
}

export async function deleteKBEntry(id: string): Promise<boolean> {
  try {
    const filePath = path.join(PATHS.kb, `${id}.json`);
    await fs.unlink(filePath);
    return true;
  } catch {
    return false;
  }
}

// ─── TF-IDF / Keyword search engine ───────────────────────────────────────────

export async function searchKB(
  query: string,
  category?: string
): Promise<{ entry: KnowledgeBaseEntry; score: number }[]> {
  if (!query || !query.trim()) {
    const all = await listKBEntries();
    const filtered = category && category !== "All" ? all.filter(e => e.category === category) : all;
    return filtered.map(e => ({ entry: e, score: 0 }));
  }

  const cleanQuery = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(word => word.length > 1 && !STOP_WORDS.has(word));

  if (cleanQuery.length === 0) {
    // Fallback if all query words were stop words
    cleanQuery.push(...query.toLowerCase().split(/\s+/).filter(Boolean));
  }

  const entries = await listKBEntries();
  const results: { entry: KnowledgeBaseEntry; score: number }[] = [];

  for (const entry of entries) {
    if (category && category !== "All" && entry.category !== category) {
      continue;
    }

    let score = 0;
    const titleText = entry.title.toLowerCase();
    const contentText = entry.content.toLowerCase();
    const tagsText = entry.tags.join(" ").toLowerCase();

    for (const word of cleanQuery) {
      // 1. Exact match in title (High weight)
      if (titleText.includes(word)) {
        score += 15;
        // Frequency in title
        const occurrences = titleText.split(word).length - 1;
        score += occurrences * 5;
      }

      // 2. Match in tags (Medium-high weight)
      if (tagsText.includes(word)) {
        score += 8;
      }

      // 3. Match in body text (Medium weight)
      if (contentText.includes(word)) {
        score += 3;
        const occurrences = contentText.split(word).length - 1;
        score += occurrences * 1.5;
      }
    }

    if (score > 0) {
      results.push({ entry, score });
    }
  }

  // Sort by score desc
  return results.sort((a, b) => b.score - a.score);
}
