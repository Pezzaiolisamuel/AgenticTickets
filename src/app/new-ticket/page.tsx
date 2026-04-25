"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

type FormState = {
  customer_email: string;
  subject: string;
  body: string;
};

type ProcessTicketResponse = {
  ticket?: {
    id: string;
  };
  error?: string;
};

const initialFormState: FormState = {
  customer_email: "",
  subject: "",
  body: "",
};

export default function NewTicketPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(initialFormState);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const response = await fetch("/api/process-ticket", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const responseText = await response.text();
      let result: ProcessTicketResponse = {};

      try {
        result = JSON.parse(responseText) as ProcessTicketResponse;
      } catch {
        if (!response.ok) {
          throw new Error(
            "The server returned an invalid response. Please try again after restarting the dev server."
          );
        }

        throw new Error("The server returned invalid JSON.");
      }

      if (!response.ok) {
        throw new Error(result.error || "Failed to process ticket.");
      }

      if (!result.ticket?.id) {
        throw new Error("Ticket processed, but no ticket id was returned.");
      }

      router.push(`/tickets/${result.ticket.id}`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to process ticket."
      );
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100">
      <section className="mx-auto max-w-3xl">
        <div className="max-w-2xl">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-sky-300">
            SupportPilot AI
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-white">
            Submit a New Ticket
          </h1>
          <p className="mt-4 text-lg text-slate-400">
            Send a support request through the full AI pipeline and jump
            straight to the processed ticket record.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-10 rounded-3xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg shadow-slate-950/20 sm:p-8"
        >
          <div className="space-y-6">
            <div>
              <label
                htmlFor="customer_email"
                className="block text-sm font-medium text-slate-300"
              >
                Customer Email
              </label>
              <input
                id="customer_email"
                type="email"
                required
                value={form.customer_email}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    customer_email: event.target.value,
                  }))
                }
                className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-slate-100 outline-none transition focus:border-sky-400"
                placeholder="customer@example.com"
              />
            </div>

            <div>
              <label
                htmlFor="subject"
                className="block text-sm font-medium text-slate-300"
              >
                Subject
              </label>
              <input
                id="subject"
                type="text"
                required
                value={form.subject}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    subject: event.target.value,
                  }))
                }
                className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-slate-100 outline-none transition focus:border-sky-400"
                placeholder="What does the customer need help with?"
              />
            </div>

            <div>
              <label
                htmlFor="body"
                className="block text-sm font-medium text-slate-300"
              >
                Body
              </label>
              <textarea
                id="body"
                required
                rows={8}
                value={form.body}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    body: event.target.value,
                  }))
                }
                className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-slate-100 outline-none transition focus:border-sky-400"
                placeholder="Describe the customer issue in detail..."
              />
            </div>
          </div>

          {errorMessage ? (
            <div className="mt-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {errorMessage}
            </div>
          ) : null}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-400">
              The ticket will be classified, matched against the knowledge base,
              and drafted automatically.
            </p>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center rounded-2xl bg-sky-500 px-5 py-3 font-medium text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300"
            >
              {isSubmitting ? "Processing..." : "Submit Ticket"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
