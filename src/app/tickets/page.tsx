import Link from "next/link";

import { supabaseServer } from "../../../lib/supabaseServer";

export const dynamic = "force-dynamic";

type TicketRow = {
  id: string;
  subject: string | null;
  category: string | null;
  urgency: string | null;
  sentiment: string | null;
  needs_human: boolean | null;
  status: string | null;
};

async function getTickets(): Promise<{
  tickets: TicketRow[];
  errorMessage: string | null;
}> {
  const { data, error } = await supabaseServer
    .from("tickets")
    .select(
      "id, subject, category, urgency, sentiment, needs_human, status, created_at"
    )
    .order("created_at", { ascending: false });

  if (error) {
    return {
      tickets: [],
      errorMessage: error.message,
    };
  }

  return {
    tickets: (data ?? []) as TicketRow[],
    errorMessage: null,
  };
}

function formatNeedsHuman(value: boolean | null): string {
  if (value === null) {
    return "Unknown";
  }

  return value ? "Yes" : "No";
}

function formatCell(value: string | null): string {
  return value?.trim() || "-";
}

export default async function TicketsPage() {
  const { tickets, errorMessage } = await getTickets();

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100">
      <section className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-sky-300">
            SupportPilot AI
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-white">
            Tickets
          </h1>
          <p className="mt-4 text-lg text-slate-400">
            Recent support tickets sorted by newest first.
          </p>
        </div>

        {errorMessage ? (
          <div className="mt-8 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
            Failed to load tickets: {errorMessage}
          </div>
        ) : (
          <div className="mt-8 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-800 text-left">
                <thead className="bg-slate-900">
                  <tr className="text-sm text-slate-400">
                    <th className="px-4 py-3 font-medium">Subject</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Urgency</th>
                    <th className="px-4 py-3 font-medium">Sentiment</th>
                    <th className="px-4 py-3 font-medium">Needs Human</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-sm text-slate-200">
                  {tickets.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-10 text-center text-slate-400"
                      >
                        No tickets found.
                      </td>
                    </tr>
                  ) : (
                    tickets.map((ticket) => (
                      <tr key={ticket.id} className="hover:bg-slate-900/80">
                        <td className="px-4 py-4">
                          <Link
                            href={`/tickets/${ticket.id}`}
                            className="font-medium text-sky-300 transition hover:text-sky-200"
                          >
                            {formatCell(ticket.subject)}
                          </Link>
                        </td>
                        <td className="px-4 py-4">{formatCell(ticket.category)}</td>
                        <td className="px-4 py-4">{formatCell(ticket.urgency)}</td>
                        <td className="px-4 py-4">{formatCell(ticket.sentiment)}</td>
                        <td className="px-4 py-4">
                          {formatNeedsHuman(ticket.needs_human)}
                        </td>
                        <td className="px-4 py-4">{formatCell(ticket.status)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
