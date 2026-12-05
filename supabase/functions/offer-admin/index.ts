import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import { runAgent } from "./agent/index.ts";
import { isValidMessage } from "./agent/utils.ts";
import {
  cancelPendingAction,
  getConversationHistory,
  getPendingAction,
  publishPendingAction,
  saveConversationTurn,
  setPendingActionState,
} from "./database/sync.ts";
import { textResponse } from "./utils/helper.ts";
import {
  type ApprovalButton,
  describePublishedAction,
  formatPendingActionPreview,
  getApprovalButtons,
  parseApprovalButtonId,
  refinePendingDraft,
} from "./approval.ts";

type OfferAdminReply = {
  message: string;
  buttons?: ApprovalButton[];
};

function jsonResponse(reply: OfferAdminReply, status = 200): Response {
  return new Response(JSON.stringify(reply), {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

function isPreviewLimitError(error: unknown): boolean {
  return error instanceof Error &&
    error.message.includes("too large to preview in WhatsApp");
}

async function handlePendingApproval(
  database: Parameters<typeof getPendingAction>[0],
  sessionId: string,
  message: string,
  buttonId: string | null,
): Promise<OfferAdminReply | null> {
  const pending = await getPendingAction(database, sessionId);
  const button = parseApprovalButtonId(buttonId);

  if (buttonId && !button) {
    return { message: "That approval button is no longer valid." };
  }
  if (button && (!pending || pending.draftId !== button.draftId)) {
    return {
      message:
        "That draft is no longer available. Please ask me to prepare it again.",
    };
  }

  const action = button?.action;
  const typedAction = message.trim().toLowerCase();
  const selectedAction = action ??
    (typedAction === "publish" || typedAction === "confirm"
      ? "publish"
      : typedAction === "cancel"
      ? "cancel"
      : typedAction === "improve" || typedAction === "improve text"
      ? "improve"
      : null);

  if (selectedAction && pending) {
    if (selectedAction === "publish") {
      if (pending.state !== "pending") {
        return {
          message:
            "This draft is being edited. Tap Keep draft before publishing.",
          buttons: getApprovalButtons(pending),
        };
      }
      const result = await publishPendingAction(
        database,
        sessionId,
        pending.draftId,
      );
      return { message: describePublishedAction(result) };
    }

    if (selectedAction === "cancel") {
      const cancelled = await cancelPendingAction(
        database,
        sessionId,
        pending.draftId,
      );
      return {
        message: cancelled
          ? "Draft cancelled. Nothing was changed on the website."
          : "That draft is no longer available.",
      };
    }

    if (selectedAction === "improve") {
      if (pending.action.operation === "delete") {
        return {
          message:
            "Deletion drafts cannot be reworded. Confirm Delete or Cancel.",
          buttons: getApprovalButtons(pending),
        };
      }
      const editing = await setPendingActionState(
        database,
        sessionId,
        pending.draftId,
        "pending",
        "editing",
      );
      if (!editing) {
        return {
          message:
            "That draft is no longer available. Please prepare it again.",
        };
      }
      return {
        message:
          "Sure. Tell me how you’d like the wording improved. I’ll keep the offer facts unchanged and show you the revised draft before publishing.",
        buttons: getApprovalButtons(editing),
      };
    }

    if (selectedAction === "keep") {
      const kept = await setPendingActionState(
        database,
        sessionId,
        pending.draftId,
        "editing",
        "pending",
      );
      if (!kept) {
        return {
          message:
            "That draft is no longer available. Please prepare it again.",
        };
      }
      return {
        message: formatPendingActionPreview(kept),
        buttons: getApprovalButtons(kept),
      };
    }
  }

  if (pending) {
    if (pending.state === "editing") {
      let revised: Awaited<ReturnType<typeof refinePendingDraft>>;
      try {
        revised = await refinePendingDraft(database, sessionId, message);
      } catch (error) {
        if (isPreviewLimitError(error)) {
          return {
            message:
              "That wording is too long to preview here. Try a shorter version, or keep the current draft.",
            buttons: getApprovalButtons(pending),
          };
        }
        throw error;
      }
      if (!revised) {
        return {
          message:
            "That draft is no longer available. Please prepare it again.",
        };
      }
      try {
        return {
          message: formatPendingActionPreview(revised),
          buttons: getApprovalButtons(revised),
        };
      } catch (error) {
        await cancelPendingAction(database, sessionId, revised.draftId);
        throw error;
      }
    }

    return {
      message:
        `A draft is waiting for your decision. Use its buttons before starting another change.\n\n${
          formatPendingActionPreview(pending)
        }`,
      buttons: getApprovalButtons(pending),
    };
  }

  if (buttonId) {
    return {
      message: "That draft is no longer available. Please prepare it again.",
    };
  }
  return null;
}

Deno.serve(
  withSupabase(
    { auth: "secret:whatsapp_forward" },
    async (request, { supabaseAdmin }) => {
      if (request.method !== "POST") {
        return textResponse("Only POST requests are supported.", 405);
      }

      const contentType = request.headers.get("content-type")?.toLowerCase() ??
        "";
      if (!contentType.startsWith("text/plain")) {
        return textResponse("Send the message as plain text.", 415);
      }

      let message: string;
      try {
        message = await request.text();
      } catch {
        return textResponse("Could not read the message body.", 400);
      }
      if (!isValidMessage(message)) {
        return textResponse("Send a message of at most 2000 characters.", 400);
      }

      try {
        const userMessage = message.trim();
        const senderId = request.headers.get("x-whatsapp-sender-id");
        if (senderId && !/^\d{5,20}$/.test(senderId)) {
          return textResponse("Invalid WhatsApp sender ID.", 400);
        }
        const sessionId = senderId ?? "admin";
        const buttonId = request.headers.get("x-whatsapp-button-id");
        if (buttonId && buttonId.length > 256) {
          return textResponse("Invalid approval button.", 400);
        }
        const history = await getConversationHistory(
          supabaseAdmin,
          sessionId,
        );
        let response = await handlePendingApproval(
          supabaseAdmin,
          sessionId,
          userMessage,
          buttonId,
        );
        if (!response) {
          const agentResponse = await runAgent(
            userMessage,
            supabaseAdmin,
            history,
            sessionId,
          );
          const pending = await getPendingAction(supabaseAdmin, sessionId);
          if (pending) {
            try {
              response = {
                message: formatPendingActionPreview(pending),
                buttons: getApprovalButtons(pending),
              };
            } catch (error) {
              await cancelPendingAction(
                supabaseAdmin,
                sessionId,
                pending.draftId,
              );
              if (isPreviewLimitError(error)) {
                response = {
                  message:
                    "This draft is too large to preview in WhatsApp. Please prepare fewer items at a time.",
                };
              } else {
                throw error;
              }
            }
          } else {
            response = { message: agentResponse };
          }
        }
        try {
          await saveConversationTurn(
            supabaseAdmin,
            sessionId,
            userMessage,
            response.message,
          );
        } catch (error) {
          console.error(
            "Offer admin response could not be saved to conversation history",
            error instanceof Error ? error.message : "Unknown error",
          );
          return jsonResponse({
            message:
              `${response.message}\n\n(Session history could not be saved.)`,
          }, 202);
        }
        return jsonResponse(response);
      } catch (error) {
        const message = error instanceof Error
          ? error.message
          : "Unknown error";
        const isRateLimit = /rate limit|tokens per minute|\bTPM\b/i.test(
          message,
        );
        console.error(
          "Offer admin request failed",
          message,
        );
        return textResponse(
          isRateLimit ? "AI_RATE_LIMITED" : "AI_PROCESSING_FAILED",
          isRateLimit ? 429 : 502,
        );
      }
    },
  ),
);
