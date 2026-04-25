import { NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";

type KbGapAction = "approve" | "reject" | "edit";

type KbGapActionBody = {
  action: KbGapAction;
  suggested_title?: string;
  suggested_article?: string;
};

function getRequiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Failed to update KB gap suggestion.";
}

function isValidActionBody(value: unknown): value is KbGapActionBody {
  if (!value || typeof value !== "object") {
    return false;
  }

  const payload = value as Record<string, unknown>;

  return (
    payload.action === "approve" ||
    payload.action === "reject" ||
    payload.action === "edit"
  );
}

function chunkText(text: string, maxLength = 1200): string[] {
  const paragraphs = text.split("\n\n");
  const chunks: string[] = [];
  let current = "";

  for (const paragraph of paragraphs) {
    if ((current + "\n\n" + paragraph).length > maxLength) {
      if (current.trim()) {
        chunks.push(current.trim());
      }
      current = paragraph;
    } else {
      current += "\n\n" + paragraph;
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks;
}

async function createEmbedding(openai: OpenAI, text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });

  return response.data[0].embedding;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const body = await request.json();

    if (!isValidActionBody(body)) {
      return NextResponse.json(
        {
          error:
            "Invalid request body. Expected action to be approve, reject, or edit.",
        },
        { status: 400 }
      );
    }

    const { id } = await context.params;
    const supabase = createClient(
      getRequiredEnv("SUPABASE_URL"),
      getRequiredEnv("SUPABASE_SERVICE_ROLE_KEY")
    );

    if (body.action === "reject") {
      const { data, error } = await supabase
        .from("kb_gap_suggestions")
        .update({
          status: "rejected",
        })
        .eq("id", id)
        .select("*")
        .single();

      if (error) {
        throw error;
      }

      return NextResponse.json({ ok: true, gap: data });
    }

    const nextTitle = body.suggested_title?.trim();
    const nextArticle = body.suggested_article?.trim();

    if (!nextTitle || !nextArticle) {
      return NextResponse.json(
        {
          error:
            "suggested_title and suggested_article are required for edit and approve actions.",
        },
        { status: 400 }
      );
    }

    if (body.action === "edit") {
      const { data, error } = await supabase
        .from("kb_gap_suggestions")
        .update({
          suggested_title: nextTitle,
          suggested_article: nextArticle,
          status: "pending",
        })
        .eq("id", id)
        .select("*")
        .single();

      if (error) {
        throw error;
      }

      return NextResponse.json({ ok: true, gap: data });
    }

    const openai = new OpenAI({
      apiKey: getRequiredEnv("OPENAI_API_KEY"),
    });

    const { data: document, error: insertDocumentError } = await supabase
      .from("documents")
      .insert({
        title: nextTitle,
        content: nextArticle,
        document_type: "guide",
      })
      .select("id, title")
      .single();

    if (insertDocumentError) {
      throw insertDocumentError;
    }

    const chunks = chunkText(nextArticle);

    for (let index = 0; index < chunks.length; index += 1) {
      const chunk = chunks[index];
      const embedding = await createEmbedding(openai, chunk);

      const { error: insertChunkError } = await supabase
        .from("document_chunks")
        .insert({
          document_id: document.id,
          chunk_text: chunk,
          chunk_index: index,
          embedding,
        });

      if (insertChunkError) {
        throw insertChunkError;
      }
    }

    const { data: approvedGap, error: approveGapError } = await supabase
      .from("kb_gap_suggestions")
      .update({
        suggested_title: nextTitle,
        suggested_article: nextArticle,
        status: "approved",
      })
      .eq("id", id)
      .select("*")
      .single();

    if (approveGapError) {
      throw approveGapError;
    }

    return NextResponse.json({
      ok: true,
      gap: approvedGap,
      document,
    });
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error) },
      { status: 500 }
    );
  }
}
