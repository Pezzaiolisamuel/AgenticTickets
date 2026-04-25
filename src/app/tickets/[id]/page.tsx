import { notFound } from "next/navigation";

import TicketReviewActions from "../../../components/TicketReviewActions";
import { supabaseServer } from "../../../../lib/supabaseServer";

export const dynamic = "force-dynamic";

type Ticket = {
  id: string;
  subject: string | null;
  body: string | null;
  status: string | null;
  category: string | null;
  urgency: string | null;
  sentiment: string | null;
  summary: string | null;
  needs_human: boolean | null;
};

type AiDraft = {
  draft_reply: string | null;
  confidence: number | null;
  should_escalate: boolean | null;
  escalation_reason: string | null;
};

function formatText(value: string | null): string {
  return value?.trim() || "-";
}

function formatBoolean(value: boolean | null): string {
  if (value === null) {
    return "Unknown";
  }

  return value ? "Yes" : "No";
}

function formatConfidence(value: number | null): string {
  if (value === null) {
    return "-";
  }

  return Number.isFinite(value) ? `${value}` : "-";
}

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [{ data: ticket, error: ticketError }, { data: drafts, error: draftsError }] =
    await Promise.all([
      supabaseServer
        .from("tickets")
        .select(
          "id, subject, body, status, category, urgency, sentiment, summary, needs_human"
        )
        .eq("id", id)
        .maybeSingle(),
      supabaseServer
        .from("ai_drafts")
        .select(
          "draft_reply, confidence, should_escalate, escalation_reason, created_at"
        )
        .eq("ticket_id", id)
        .order("created_at", { ascending: false })
        .limit(1),
    ]);

  if (ticketError) {
    throw new Error(`Failed to load ticket: ${ticketError.message}`);
  }

  if (!ticket) {
    notFound();
  }

  if (draftsError) {
    throw new Error(`Failed to load AI drafts: ${draftsError.message}`);
  }

  const typedTicket = ticket as Ticket;
  const latestDraft = (drafts?.[0] ?? null) as AiDraft | null;

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100">
      <section className="mx-auto max-w-5xl">
        <div className="max-w-3xl">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-sky-300">
            SupportPilot AI
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-white">
            Ticket Detail
          </h1>
          <p className="mt-4 text-lg text-slate-400">
            Customer ticket context and the latest AI-generated response draft.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-[1.3fr_0.9fr]">
          <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg shadow-slate-950/20">
            <h2 className="text-xl font-semibold text-white">Customer Ticket</h2>

            <div className="mt-6 space-y-5">
              <div>
                <p className="text-sm font-medium text-slate-400">Subject</p>
                <p className="mt-2 text-lg text-slate-100">
                  {formatText(typedTicket.subject)}
                </p>
              </div>

              <div>
                <p className="text-sm font-medium text-slate-400">Status</p>
                <div className="mt-2 inline-flex rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-sm font-medium text-sky-300">
                  {formatText(typedTicket.status)}
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-slate-400">Body</p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-300">
                  {formatText(typedTicket.body)}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                  <p className="text-sm font-medium text-slate-400">Category</p>
                  <p className="mt-2 text-slate-100">
                    {formatText(typedTicket.category)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                  <p className="text-sm font-medium text-slate-400">Urgency</p>
                  <p className="mt-2 text-slate-100">
                    {formatText(typedTicket.urgency)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                  <p className="text-sm font-medium text-slate-400">Sentiment</p>
                  <p className="mt-2 text-slate-100">
                    {formatText(typedTicket.sentiment)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                  <p className="text-sm font-medium text-slate-400">
                    Needs Human
                  </p>
                  <p className="mt-2 text-slate-100">
                    {formatBoolean(typedTicket.needs_human)}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-slate-400">Summary</p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-300">
                  {formatText(typedTicket.summary)}
                </p>
              </div>
            </div>
          </article>

          <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg shadow-slate-950/20">
            <h2 className="text-xl font-semibold text-white">Latest AI Draft</h2>

            {latestDraft ? (
              <div className="mt-6 space-y-5">
                <div>
                  <p className="text-sm font-medium text-slate-400">Reply</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-300">
                    {formatText(latestDraft.draft_reply)}
                  </p>
                </div>

                <div className="grid gap-4">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                    <p className="text-sm font-medium text-slate-400">
                      Confidence
                    </p>
                    <p className="mt-2 text-slate-100">
                      {formatConfidence(latestDraft.confidence)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                    <p className="text-sm font-medium text-slate-400">
                      Should Escalate
                    </p>
                    <p className="mt-2 text-slate-100">
                      {formatBoolean(latestDraft.should_escalate)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                    <p className="text-sm font-medium text-slate-400">
                      Escalation Reason
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-300">
                      {formatText(latestDraft.escalation_reason)}
                    </p>
                  </div>
                </div>

                <TicketReviewActions
                  ticketId={typedTicket.id}
                  initialDraftReply={latestDraft.draft_reply ?? ""}
                />
              </div>
            ) : (
              <div className="mt-6 rounded-xl border border-dashed border-slate-700 bg-slate-950/40 p-5 text-sm text-slate-400">
                No draft generated yet
              </div>
            )}

            {!latestDraft ? (
              <TicketReviewActions
                ticketId={typedTicket.id}
                initialDraftReply=""
              />
            ) : null}
          </article>
        </div>
      </section>
    </main>
  );
}
