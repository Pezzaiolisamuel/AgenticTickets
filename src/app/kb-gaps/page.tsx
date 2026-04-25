import { supabaseServer } from "../../../lib/supabaseServer";
import KbGapReviewActions from "../../components/KbGapReviewActions";

export const dynamic = "force-dynamic";

type KbGapSuggestion = {
  id: string;
  suggested_title: string | null;
  reason: string | null;
  suggested_article: string | null;
  status: string | null;
  created_at: string | null;
};

function formatText(value: string | null): string {
  return value?.trim() || "-";
}

function formatDate(value: string | null): string {
  if (!value) {
    return "-";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default async function KbGapsPage() {
  const { data, error } = await supabaseServer
    .from("kb_gap_suggestions")
    .select("id, suggested_title, reason, suggested_article, status, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load KB gap suggestions: ${error.message}`);
  }

  const suggestions = (data ?? []) as KbGapSuggestion[];

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100">
      <section className="mx-auto max-w-5xl">
        <div className="max-w-2xl">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-sky-300">
            SupportPilot AI
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-white">
            KB Gaps
          </h1>
          <p className="mt-4 text-lg text-slate-400">
            Suggested knowledge base additions based on unresolved support
            patterns and weak retrieval coverage.
          </p>
        </div>

        {suggestions.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-6 text-sm text-slate-400">
            No KB gap suggestions found.
          </div>
        ) : (
          <div className="mt-10 space-y-5">
            {suggestions.map((suggestion) => (
              <article
                key={suggestion.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg shadow-slate-950/20"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-400">
                      Suggested Title
                    </p>
                    <h2 className="mt-2 text-2xl font-semibold text-white">
                      {formatText(suggestion.suggested_title)}
                    </h2>
                  </div>

                  <div className="rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-sm font-medium text-sky-300">
                    {formatText(suggestion.status)}
                  </div>
                </div>

                <div className="mt-6 grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                    <p className="text-sm font-medium text-slate-400">Reason</p>
                    <p className="mt-2 text-sm leading-7 text-slate-300">
                      {formatText(suggestion.reason)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                    <p className="text-sm font-medium text-slate-400">
                      Suggested Article
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-300">
                      {formatText(suggestion.suggested_article)}
                    </p>
                  </div>
                </div>

                <p className="mt-5 text-sm text-slate-500">
                  Created {formatDate(suggestion.created_at)}
                </p>

                {suggestion.status === "pending" ? (
                  <KbGapReviewActions
                    gapId={suggestion.id}
                    initialTitle={suggestion.suggested_title ?? ""}
                    initialArticle={suggestion.suggested_article ?? ""}
                  />
                ) : (
                  <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-950/40 px-4 py-3 text-sm text-slate-400">
                    This suggestion has been marked as{" "}
                    <span className="font-medium text-slate-200">
                      {formatText(suggestion.status)}
                    </span>
                    .
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
