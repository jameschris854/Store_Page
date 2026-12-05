import {
  formatPendingActionPreview,
  getApprovalButtons,
  parseApprovalButtonId,
} from "../approval.ts";
import type { PendingActionRecord } from "../database/sync.ts";

const draftId = "123e4567-e89b-42d3-a456-426614174000";

Deno.test("formats an unpublished offer as a WhatsApp card preview", () => {
  const pending: PendingActionRecord = {
    sessionId: "123456789",
    draftId,
    action: {
      operation: "create",
      contentType: "offer",
      records: [{
        title: "Back to school",
        description: "Save 20% on notebooks",
        expiresAt: "2027-01-01T00:00:00.000Z",
      }],
    },
    snapshot: null,
    state: "pending",
    expiresAt: "2026-12-05T12:30:00.000Z",
  };
  const preview = formatPendingActionPreview(pending);
  const buttons = getApprovalButtons(pending);

  if (
    !preview.includes("OFFER") ||
    !preview.includes("Back to school") ||
    !preview.includes("Save 20% on notebooks") ||
    !preview.includes("Valid until:") ||
    !preview.includes("nothing is live yet") ||
    buttons.map(({ title }) => title).join(",") !==
      "Publish,Improve text,Cancel"
  ) {
    throw new Error(
      "Expected an unpublished offer preview and approval buttons",
    );
  }
});

Deno.test("does not offer copy refinement for deletion drafts", () => {
  const pending: PendingActionRecord = {
    sessionId: "123456789",
    draftId,
    action: {
      operation: "delete",
      contentType: "announcement",
      ids: [7],
    },
    snapshot: [{ id: 7, title: "New diaries", description: "Now available" }],
    state: "pending",
    expiresAt: "2026-12-05T12:30:00.000Z",
  };
  const buttons = getApprovalButtons(pending);

  if (
    buttons.map(({ title }) => title).join(",") !== "Delete,Cancel" ||
    !formatPendingActionPreview(pending).includes("DELETE DRAFT")
  ) {
    throw new Error("Expected a deletion review without copy-edit controls");
  }
});

Deno.test("validates approval button IDs and binds them to a draft", () => {
  const parsed = parseApprovalButtonId(`publish:${draftId}`);
  if (
    parsed?.action !== "publish" ||
    parsed.draftId !== draftId ||
    parseApprovalButtonId("publish:not-a-uuid") !== null
  ) {
    throw new Error("Expected approval buttons to carry a valid draft ID");
  }
});
