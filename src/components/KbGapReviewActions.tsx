"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type KbGapReviewActionsProps = {
  gapId: string;
  initialTitle: string;
  initialArticle: string;
};

type KbGapAction = "approve" | "reject" | "edit";

type KbGapActionResponse = {
  error?: string;
};

export default function KbGapReviewActions({
  gapId,
  initialTitle,
  initialArticle,
}: KbGapReviewActionsProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initialTitle);
  const [article, setArticle] = useState(initialArticle);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function submitAction(action: KbGapAction) {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await fetch(`/api/kb-gaps/${gapId}/action`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action,
          ...(action === "reject"
            ? {}
            : {
                suggested_title: title,
                suggested_article: article,
              }),
        }),
      });

      const responseText = await response.text();
      let result: KbGapActionResponse = {};

      try {
        result = JSON.parse(responseText) as KbGapActionResponse;
      } catch {
        if (!response.ok) {
          throw new Error(
            "The server returned an invalid response. Please try again."
          );
        }
      }

      if (!response.ok) {
        throw new Error(result.error || "Failed to update KB gap suggestion.");
      }

      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to update KB gap suggestion."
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
            Refine the suggested article or approve it as a real knowledge-base
            document.
          </p>
        </div>
        {isLoading ? (
          <span className="rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.2em] text-sky-300">
            Saving
          </span>
        ) : null}
      </div>

      <div className="mt-5 space-y-5">
        <div>
          <label
            htmlFor={`kb-gap-title-${gapId}`}
            className="block text-sm font-medium text-slate-300"
          >
            Suggested Title
          </label>
          <input
            id={`kb-gap-title-${gapId}`}
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            disabled={isLoading}
            className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-slate-100 outline-none transition focus:border-sky-400 disabled:cursor-not-allowed disabled:opacity-70"
          />
        </div>

        <div>
          <label
            htmlFor={`kb-gap-article-${gapId}`}
            className="block text-sm font-medium text-slate-300"
          >
            Suggested Article
          </label>
          <textarea
            id={`kb-gap-article-${gapId}`}
            rows={12}
            value={article}
            onChange={(event) => setArticle(event.target.value)}
            disabled={isLoading}
            className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-slate-100 outline-none transition focus:border-sky-400 disabled:cursor-not-allowed disabled:opacity-70"
          />
        </div>
      </div>

      {errorMessage ? (
        <div className="mt-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {errorMessage}
        </div>
      ) : null}

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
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
          Approve as KB Article
        </button>
        <button
          type="button"
          onClick={() => submitAction("reject")}
          disabled={isLoading}
          className="rounded-2xl bg-rose-500 px-4 py-3 font-medium text-white transition hover:bg-rose-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300"
        >
          Reject
        </button>
      </div>
    </div>
  );
}
