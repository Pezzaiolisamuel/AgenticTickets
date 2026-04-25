import { NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";

type ProcessTicketBody = {
  customer_email: string;
  subject: string;
  body: string;
};

type TicketRow = {
  id: string;
  customer_email: string | null;
  subject: string | null;
  body: string | null;
  status: string | null;
  category?: string | null;
  urgency?: string | null;
  sentiment?: string | null;
  summary?: string | null;
  needs_human?: boolean | null;
};

type TicketClassification = {
  category: string;
  urgency: string;
  sentiment: string;
  summary: string;
  needs_human: boolean;
};

type MatchedChunk = {
  id?: string;
  title?: string | null;
  similarity?: number | null;
  chunk_text?: string | null;
  [key: string]: unknown;
};

type DraftReplyResult = {
  draft_reply: string;
  confidence: number;
  sources_used: string[];
  should_escalate: boolean;
  escalation_reason: string;
};

type KbGapResult = {
  is_gap: boolean;
  suggested_title: string;
  reason: string;
  suggested_article: string;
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

  return "Failed to process ticket.";
}

function cleanJsonResponse(text: string): string {
  return text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function parseModelJson<T>(text: string): T {
  const cleaned = cleanJsonResponse(text);
  return JSON.parse(cleaned) as T;
}

function normalizeString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeBoolean(value: unknown): boolean {
  return value === true;
}

function normalizeNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
}

function isValidRequestBody(value: unknown): value is ProcessTicketBody {
  if (!value || typeof value !== "object") {
    return false;
  }

  const payload = value as Record<string, unknown>;

  return (
    typeof payload.customer_email === "string" &&
    typeof payload.subject === "string" &&
    typeof payload.body === "string"
  );
}

function buildKbContext(matches: MatchedChunk[]): string {
  if (matches.length === 0) {
    return "No knowledge-base matches found.";
  }

  return matches
    .map(
      (match, index) => `
Source ${index + 1}: ${normalizeString(match.title) || "Untitled"}
Similarity: ${typeof match.similarity === "number" ? match.similarity : "n/a"}
Content:
${normalizeString(match.chunk_text) || "No content available."}
`
    )
    .join("\n---\n");
}

async function createEmbedding(openai: OpenAI, text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });

  return response.data[0].embedding;
}

async function classifyTicket(
  openai: OpenAI,
  subject: string,
  body: string
): Promise<TicketClassification> {
  const response = await openai.responses.create({
    model: "gpt-4.1-mini",
    input: `
You classify SaaS support tickets.

Allowed categories:
billing, login, technical_bug, feature_request, cancellation, security, other

Urgency values:
low, medium, high

Sentiment values:
calm, confused, frustrated, angry

Return raw valid JSON only. Do not use markdown. Do not wrap the JSON in code fences.
{
  "category": string,
  "urgency": string,
  "sentiment": string,
  "summary": string,
  "needs_human": boolean
}

Rules:
- Billing refunds require human review.
- Security issues require human review.
- Angry customers require human review.
- If unsure, needs_human = true.

Subject: ${subject}

Body: ${body}
`,
  });

  const parsed = parseModelJson<Partial<TicketClassification>>(response.output_text);

  return {
    category: normalizeString(parsed.category) || "other",
    urgency: normalizeString(parsed.urgency) || "medium",
    sentiment: normalizeString(parsed.sentiment) || "confused",
    summary: normalizeString(parsed.summary),
    needs_human: normalizeBoolean(parsed.needs_human),
  };
}

async function retrieveChunks(
  openai: OpenAI,
  supabase: any,
  subject: string,
  body: string
): Promise<MatchedChunk[]> {
  const queryEmbedding = await createEmbedding(openai, `${subject}\n\n${body}`);

  const { data, error } = await supabase.rpc("match_document_chunks", {
    query_embedding: queryEmbedding,
    match_count: 5,
  });

  if (error) {
    throw error;
  }

  return (data ?? []) as MatchedChunk[];
}

async function generateDraftReply(
  openai: OpenAI,
  subject: string,
  body: string,
  classification: TicketClassification,
  matches: MatchedChunk[]
): Promise<DraftReplyResult> {
  const response = await openai.responses.create({
    model: "gpt-4.1-mini",
    input: `
You are a support assistant for a SaaS company.

Use only the provided knowledge-base context.
Do not invent policies.
If the answer is not in the context, say that the issue requires human review.

Return raw valid JSON only. Do not use markdown. Do not wrap the JSON in code fences.
{
  "draft_reply": string,
  "confidence": number,
  "sources_used": string[],
  "should_escalate": boolean,
  "escalation_reason": string
}

Ticket:
Subject: ${subject}
Body: ${body}

Classification:
${JSON.stringify(classification, null, 2)}

Knowledge-base context:
${buildKbContext(matches)}
`,
  });

  const parsed = parseModelJson<Partial<DraftReplyResult>>(response.output_text);

  return {
    draft_reply: normalizeString(parsed.draft_reply),
    confidence: normalizeNumber(parsed.confidence),
    sources_used: normalizeStringArray(parsed.sources_used),
    should_escalate: normalizeBoolean(parsed.should_escalate),
    escalation_reason: normalizeString(parsed.escalation_reason),
  };
}

async function detectKbGap(
  openai: OpenAI,
  subject: string,
  body: string,
  matches: MatchedChunk[],
  draft: DraftReplyResult
): Promise<KbGapResult> {
  const response = await openai.responses.create({
    model: "gpt-4.1-mini",
    input: `
You are a SaaS support knowledge-base analyst.

Decide whether the current knowledge base is missing useful documentation.

Return raw valid JSON only. Do not use markdown. Do not wrap in code fences.

JSON format:
{
  "is_gap": boolean,
  "suggested_title": string,
  "reason": string,
  "suggested_article": string
}

Rules:
- If the existing documentation clearly answers the ticket, is_gap should be false.
- If the answer requires information not found in the documentation, is_gap should be true.
- If the draft reply has confidence below 0.75, is_gap should be true.
- If no relevant knowledge-base chunks were found, is_gap should be true.
- Do not create a gap just because the issue needs human review.
- Billing, refunds, and security can require human review even when documentation exists.

Ticket:
Subject: ${subject}
Body: ${body}

AI Draft:
${JSON.stringify(draft, null, 2)}

Knowledge-base context:
${buildKbContext(matches)}
`,
  });

  const parsed = parseModelJson<Partial<KbGapResult>>(response.output_text);

  return {
    is_gap: normalizeBoolean(parsed.is_gap),
    suggested_title: normalizeString(parsed.suggested_title),
    reason: normalizeString(parsed.reason),
    suggested_article: normalizeString(parsed.suggested_article),
  };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (!isValidRequestBody(body)) {
      return NextResponse.json(
        {
          error:
            "Invalid request body. Expected customer_email, subject, and body as strings.",
        },
        { status: 400 }
      );
    }

    const customerEmail = body.customer_email.trim();
    const subject = body.subject.trim();
    const ticketBody = body.body.trim();

    if (!customerEmail || !subject || !ticketBody) {
      return NextResponse.json(
        {
          error: "customer_email, subject, and body are required.",
        },
        { status: 400 }
      );
    }

    const openai = new OpenAI({
      apiKey: getRequiredEnv("OPENAI_API_KEY"),
    });

    const supabase = createClient(
      getRequiredEnv("SUPABASE_URL"),
      getRequiredEnv("SUPABASE_SERVICE_ROLE_KEY")
    );

    const { data: insertedTicket, error: insertTicketError } = await supabase
      .from("tickets")
      .insert({
        title: subject,
        customer_email: customerEmail,
        subject,
        body: ticketBody,
        status: "new",
      })
      .select("*")
      .single();

    if (insertTicketError) {
      throw insertTicketError;
    }

    const ticket = insertedTicket as TicketRow;

    const classification = await classifyTicket(openai, subject, ticketBody);

    const { data: updatedTicket, error: updateTicketError } = await supabase
      .from("tickets")
      .update({
        category: classification.category,
        urgency: classification.urgency,
        sentiment: classification.sentiment,
        summary: classification.summary,
        needs_human: classification.needs_human,
      })
      .eq("id", ticket.id)
      .select("*")
      .single();

    if (updateTicketError) {
      throw updateTicketError;
    }

    const matches = await retrieveChunks(
      openai,
      supabase,
      subject,
      ticketBody
    );

    const draft = await generateDraftReply(
      openai,
      subject,
      ticketBody,
      classification,
      matches
    );

    const { error: insertDraftError } = await supabase.from("ai_drafts").insert({
      ticket_id: ticket.id,
      draft_reply: draft.draft_reply,
      confidence: draft.confidence,
      sources: draft.sources_used,
      should_escalate: draft.should_escalate,
      escalation_reason: draft.escalation_reason,
    });

    if (insertDraftError) {
      throw insertDraftError;
    }

    const { data: reviewReadyTicket, error: reviewReadyTicketError } =
      await supabase
        .from("tickets")
        .update({
          status: "awaiting_review",
        })
        .eq("id", ticket.id)
        .select("*")
        .single();

    if (reviewReadyTicketError) {
      throw reviewReadyTicketError;
    }

    const gap = await detectKbGap(openai, subject, ticketBody, matches, draft);

    if (gap.is_gap) {
      const { error: insertGapError } = await supabase
        .from("kb_gap_suggestions")
        .insert({
          ticket_subject: subject,
          ticket_body: ticketBody,
          suggested_title: gap.suggested_title,
          suggested_article: gap.suggested_article,
          reason: gap.reason,
          status: "pending",
        });

      if (insertGapError) {
        throw insertGapError;
      }
    }

    return NextResponse.json({
      ticket: reviewReadyTicket ?? updatedTicket,
      classification,
      matches,
      draft,
      gap,
    });
  } catch (error) {
    const message = getErrorMessage(error);

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
