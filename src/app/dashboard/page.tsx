import { supabaseServer } from "../../../lib/supabaseServer";

export const dynamic = "force-dynamic";

const cards = [
  { table: "tickets", label: "Tickets" },
  { table: "documents", label: "Documents" },
  { table: "document_chunks", label: "Document Chunks" },
  { table: "kb_gap_suggestions", label: "KB Gap Suggestions" },
] as const;

type TableName = (typeof cards)[number]["table"];

async function getCount(table: TableName): Promise<number> {
  const { count, error } = await supabaseServer
    .from(table)
    .select("*", { count: "exact", head: true });

  if (error) {
    throw new Error(`Failed to load count for ${table}: ${error.message}`);
  }

  return count ?? 0;
}

export default async function DashboardPage() {
  const counts = await Promise.all(cards.map((card) => getCount(card.table)));

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100">
      <section className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-sky-300">
            SupportPilot AI
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-white">
            Dashboard
          </h1>
          <p className="mt-4 text-lg text-slate-400">
            A quick snapshot of support activity, knowledge assets, and
            documentation gaps across the project.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card, index) => (
            <article
              key={card.table}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg shadow-slate-950/20"
            >
              <p className="text-sm font-medium text-slate-400">{card.label}</p>
              <p className="mt-4 text-4xl font-semibold tracking-tight text-white">
                {counts[index]}
              </p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
