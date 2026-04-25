import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

type TicketAction = "approve" | "reject" | "escalate" | "edit";

type TicketActionBody = {
  action: TicketAction;
  draft_reply?: string;
};

function getRequiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Failed to update ticket.";
}

function isValidActionBody(value: unknown): value is TicketActionBody {
  if (!value || typeof value !== "object") {
    return false;
  }

  const payload = value as Record<string, unknown>;

  return (
    payload.action === "approve" ||
    payload.action === "reject" ||
    payload.action === "escalate" ||
    payload.action === "edit"
  );
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const body = await request.json();

    if (!isValidActionBody(body)) {
      return NextResponse.json(
        {
          error:
            "Invalid request body. Expected action to be approve, reject, escalate, or edit.",
        },
        { status: 400 }
      );
    }

    const { id } = await context.params;
    const supabase = createClient(
      getRequiredEnv("SUPABASE_URL"),
      getRequiredEnv("SUPABASE_SERVICE_ROLE_KEY")
    );

    if (body.action === "edit") {
      const nextDraftReply = body.draft_reply?.trim();

      if (!nextDraftReply) {
        return NextResponse.json(
          {
            error: "draft_reply is required when action is edit.",
          },
          { status: 400 }
        );
      }

      const { data: latestDraft, error: latestDraftError } = await supabase
        .from("ai_drafts")
        .select("id")
        .eq("ticket_id", id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (latestDraftError) {
        throw latestDraftError;
      }

      if (!latestDraft) {
        return NextResponse.json(
          {
            error: "No AI draft exists for this ticket yet.",
          },
          { status: 404 }
        );
      }

      const { error: updateDraftError } = await supabase
        .from("ai_drafts")
        .update({
          draft_reply: nextDraftReply,
        })
        .eq("id", latestDraft.id);

      if (updateDraftError) {
        throw updateDraftError;
      }

      const { data: updatedTicket, error: updateTicketError } = await supabase
        .from("tickets")
        .update({
          status: "awaiting_review",
        })
        .eq("id", id)
        .select("*")
        .single();

      if (updateTicketError) {
        throw updateTicketError;
      }

      return NextResponse.json({
        ok: true,
        ticket: updatedTicket,
      });
    }

    const ticketUpdate =
      body.action === "approve"
        ? { status: "approved" }
        : body.action === "reject"
          ? { status: "rejected" }
          : { status: "escalated", needs_human: true };

    const { data: updatedTicket, error: updateTicketError } = await supabase
      .from("tickets")
      .update(ticketUpdate)
      .eq("id", id)
      .select("*")
      .single();

    if (updateTicketError) {
      throw updateTicketError;
    }

    return NextResponse.json({
      ok: true,
      ticket: updatedTicket,
    });
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error) },
      { status: 500 }
    );
  }
}
