"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type TicketReviewActionsProps = {
  ticketId: string;
  initialDraftReply: string;
};

type ActionName = "approve" | "reject" | "escalate" | "edit";

type TicketActionResponse = {
  error?: string;
};

export default function TicketReviewActions({
  ticketId,
  initialDraftReply,
}: TicketReviewActionsProps) {
  const router = useRouter();
  const [draftReply, setDraftReply] = useState(initialDraftReply);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function submitAction(action: ActionName) {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await fetch(`/api/tickets/${ticketId}/action`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action,
          ...(action === "edit" ? { draft_reply: draftReply } : {}),
        }),
      });

      const responseText = await response.text();
      let result: TicketActionResponse = {};

      try {
        result = JSON.parse(responseText) as TicketActionResponse;
      } catch {
        if (!response.ok) {
          throw new Error(
            "The server returned an invalid response. Please try again."
          );
        }
      }

      if (!response.ok) {
        throw new Error(result.error || "Failed to update ticket.");
      }

      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to update ticket."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-950/40 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-white">Review Actions</h3>
          <p className="mt-1 text-sm text-slate-400">
            Edit the draft reply or choose a review outcome for this ticket.
          </p>
        </div>
        {isLoading ? (
          <span className="rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.2em] text-sky-300">
            Saving
          </span>
        ) : null}
      </div>

      <div className="mt-5">
        <label
          htmlFor="ticket-review-draft"
          className="block text-sm font-medium text-slate-300"
        >
          Draft Reply
        </label>
        <textarea
          id="ticket-review-draft"
          rows={10}
          value={draftReply}
          onChange={(event) => setDraftReply(event.target.value)}
          disabled={isLoading}
          className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-slate-100 outline-none transition focus:border-sky-400 disabled:cursor-not-allowed disabled:opacity-70"
          placeholder="No draft reply yet."
        />
      </div>

      {errorMessage ? (
        <div className="mt-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {errorMessage}
        </div>
      ) : null}

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => submitAction("edit")}
          disabled={isLoading}
          className="rounded-2xl bg-sky-500 px-4 py-3 font-medium text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300"
        >
          Save Edit
        </button>
        <button
          type="button"
          onClick={() => submitAction("approve")}
          disabled={isLoading}
          className="rounded-2xl bg-emerald-500 px-4 py-3 font-medium text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300"
        >
          Approve
        </button>
        <button
          type="button"
          onClick={() => submitAction("reject")}
          disabled={isLoading}
          className="rounded-2xl bg-rose-500 px-4 py-3 font-medium text-white transition hover:bg-rose-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300"
        >
          Reject
        </button>
        <button
          type="button"
          onClick={() => submitAction("escalate")}
          disabled={isLoading}
          className="rounded-2xl bg-amber-400 px-4 py-3 font-medium text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300"
        >
          Escalate
        </button>
      </div>
    </div>
  );
}
