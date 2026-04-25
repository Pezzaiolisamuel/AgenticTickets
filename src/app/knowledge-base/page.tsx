import { supabaseServer } from "../../../lib/supabaseServer";

export const dynamic = "force-dynamic";

type DocumentRow = {
  id: string;
  title: string | null;
  document_type: string | null;
  created_at: string | null;
};

type DocumentChunkRow = {
  document_id: string | number | null;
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

export default async function KnowledgeBasePage() {
  const { data: documents, error: documentsError } = await supabaseServer
    .from("documents")
    .select("id, title, document_type, created_at")
    .order("created_at", { ascending: false });

  if (documentsError) {
    throw new Error(`Failed to load documents: ${documentsError.message}`);
  }

  const documentList = (documents ?? []) as DocumentRow[];
  const documentIds = documentList.map((document) => document.id);

  let chunkCounts = new Map<string, number>();

  if (documentIds.length > 0) {
    const { data: chunks, error: chunksError } = await supabaseServer
      .from("document_chunks")
      .select("document_id")
      .in("document_id", documentIds);

    if (chunksError) {
      throw new Error(`Failed to load chunk counts: ${chunksError.message}`);
    }

    chunkCounts = ((chunks ?? []) as DocumentChunkRow[]).reduce(
      (counts, chunk) => {
        const documentId = String(chunk.document_id);
        counts.set(documentId, (counts.get(documentId) ?? 0) + 1);
        return counts;
      },
      new Map<string, number>()
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100">
      <section className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-sky-300">
            SupportPilot AI
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-white">
            Knowledge Base
          </h1>
          <p className="mt-4 text-lg text-slate-400">
            Source documents used to power retrieval, drafting, and support
            knowledge workflows.
          </p>
        </div>

        {documentList.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-6 text-sm text-slate-400">
            No documents found.
          </div>
        ) : (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {documentList.map((document) => (
              <article
                key={document.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg shadow-slate-950/20"
              >
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-sky-300">
                  {formatText(document.document_type)}
                </p>
                <h2 className="mt-3 text-xl font-semibold text-white">
                  {formatText(document.title)}
                </h2>

                <div className="mt-6 space-y-3 text-sm text-slate-400">
                  <div className="flex items-center justify-between gap-4">
                    <span>Created</span>
                    <span className="text-slate-200">
                      {formatDate(document.created_at)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span>Chunks</span>
                    <span className="text-slate-200">
                      {chunkCounts.get(document.id) ?? 0}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
