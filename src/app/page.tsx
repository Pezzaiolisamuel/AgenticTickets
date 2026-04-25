import Link from "next/link";

const navigation = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/tickets", label: "Tickets" },
  { href: "/knowledge-base", label: "Knowledge Base" },
  { href: "/kb-gaps", label: "KB Gaps" },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <section className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-20">
        <div className="max-w-3xl">
          <span className="inline-flex rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-sm font-medium text-sky-300">
            AI Support Operations Portfolio
          </span>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-6xl">
            SupportPilot AI
          </h1>
          <p className="mt-6 text-lg leading-8 text-slate-300">
            SupportPilot AI is a portfolio project that showcases an
            AI-assisted support workflow, including ticket handling, knowledge
            base retrieval, and insight tracking for documentation gaps.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-2xl border border-slate-800 bg-slate-900/70 p-5 transition hover:border-sky-400/40 hover:bg-slate-900"
            >
              <div className="flex items-center justify-between">
                <span className="text-lg font-semibold text-white">
                  {item.label}
                </span>
                <span className="text-slate-500 transition group-hover:text-sky-300">
                  {"->"}
                </span>
              </div>
              <p className="mt-2 text-sm text-slate-400">
                Open the {item.label.toLowerCase()} view.
              </p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
