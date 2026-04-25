import dotenv from "dotenv";
dotenv.config();

import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function createEmbedding(text: string) {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });

  return response.data[0].embedding;
}

function parseModelJson(text: string) {
  const cleaned = text
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();

  return JSON.parse(cleaned);
}

async function classifyTicket(subject: string, body: string) {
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

  return parseModelJson(response.output_text);
}

async function retrieveChunks(subject: string, body: string) {
  const ticketEmbedding = await createEmbedding(`${subject}\n\n${body}`);

  const { data, error } = await supabase.rpc("match_document_chunks", {
    query_embedding: ticketEmbedding,
    match_count: 5,
  });

  if (error) throw error;

  return data;
}

async function detectKbGap(
  subject: string,
  body: string,
  matches: any[],
  draft: any
) {
  const kbContext = matches
    .map(
      (match, index) => `
Source ${index + 1}: ${match.title}
Content:
${match.chunk_text}
`
    )
    .join("\n---\n");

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
${kbContext}
`,
  });

  return parseModelJson(response.output_text);
}

async function saveKbGapSuggestion(
  subject: string,
  body: string,
  gap: any
) {
  if (!gap.is_gap) {
    console.log("\nNO KB GAP DETECTED");
    return;
  }

  const { error } = await supabase
    .from("kb_gap_suggestions")
    .insert({
      ticket_subject: subject,
      ticket_body: body,
      suggested_title: gap.suggested_title,
      suggested_article: gap.suggested_article,
      reason: gap.reason,
      status: "pending",
    });

  if (error) throw error;

  console.log("\nKB GAP SAVED:");
  console.log(gap);
}

async function generateDraftReply(
  subject: string,
  body: string,
  classification: any,
  matches: any[]
) {
  const kbContext = matches
    .map(
      (match, index) => `
Source ${index + 1}: ${match.title}
Similarity: ${match.similarity}
Content:
${match.chunk_text}
`
    )
    .join("\n---\n");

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
${kbContext}
`,
  });

  return parseModelJson(response.output_text);
}


async function main() {

const subject = "How do I export my data?";

const body = `
I need to export all my workspace data as a CSV file.
Where can I download my data export?
`;

  const classification = await classifyTicket(subject, body);
  console.log("CLASSIFICATION:");
  console.log(classification);

  const matches = await retrieveChunks(subject, body);
  console.log("\nMATCHED KB CHUNKS:");
  console.log(matches);

  const draft = await generateDraftReply(
    subject,
    body,
    classification,
    matches
  );

  
const gap = await detectKbGap(subject, body, matches, draft);

console.log("\nKB GAP DETECTION:");
console.log(gap);

await saveKbGapSuggestion(subject, body, gap);



  console.log("\nDRAFT REPLY:");
  console.log(draft);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});