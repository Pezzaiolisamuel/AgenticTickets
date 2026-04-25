import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";
import "dotenv/config";

import dotenv from "dotenv";
dotenv.config(); // or { path: ".env.local" }

console.log("API KEY:", process.env.OPENAI_API_KEY);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function chunkText(text: string, maxLength = 1200) {
  const paragraphs = text.split("\n\n");
  const chunks: string[] = [];
  let current = "";

  for (const paragraph of paragraphs) {
    if ((current + "\n\n" + paragraph).length > maxLength) {
      if (current.trim()) chunks.push(current.trim());
      current = paragraph;
    } else {
      current += "\n\n" + paragraph;
    }
  }

  if (current.trim()) chunks.push(current.trim());

  return chunks;
}

async function createEmbedding(text: string) {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });

  return response.data[0].embedding;
}

async function main() {
  const { data: documents, error } = await supabase
    .from("documents")
    .select("id, title, content");

  if (error) throw error;
  if (!documents) return;

  for (const doc of documents) {
    if (!doc.content) continue;

    console.log(`Processing: ${doc.title}`);

    const chunks = chunkText(doc.content);

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const embedding = await createEmbedding(chunk);

      const { error: insertError } = await supabase
        .from("document_chunks")
        .insert({
    document_id: doc.id,
    chunk_text: chunk,
    chunk_index: i,
    embedding,
        });

      if (insertError) throw insertError;

      console.log(`Inserted chunk ${i + 1}/${chunks.length}`);
    }
  }

  console.log("Done embedding documents.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});