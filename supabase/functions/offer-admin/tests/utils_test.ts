import { isValidMessage } from "../agent/utils.ts";
import {
  createBulkAnnouncementsSchema,
  createBulkOffersSchema,
} from "../agent/schema.ts";
import { conversationTurnsToMessages } from "../database/sync.ts";

Deno.test("requires a non-empty message no longer than 2000 characters", () => {
  if (!isValidMessage("List all offers")) {
    throw new Error("Expected a normal message to be valid");
  }
  for (const message of ["", "  ", "x".repeat(2_001)]) {
    if (isValidMessage(message)) {
      throw new Error("Expected empty and oversized messages to be invalid");
    }
  }
});

Deno.test("announcements accept content without expiry and reject offer-only fields", () => {
  const valid = createBulkAnnouncementsSchema.safeParse({
    announcements: [{ title: "Christmas decor", description: "Now available" }],
  });
  const withExpiry = createBulkAnnouncementsSchema.safeParse({
    announcements: [{
      title: "Christmas decor",
      description: "Now available",
      expiresAt: null,
    }],
  });

  if (!valid.success || withExpiry.success) {
    throw new Error("Expected announcements to omit expiry dates");
  }
});

Deno.test("offers still require an expiry value or null", () => {
  const withoutExpiry = createBulkOffersSchema.safeParse({
    offers: [{ title: "School supplies", description: "Save today" }],
  });
  const withoutExpiryValue = createBulkOffersSchema.safeParse({
    offers: [{
      title: "School supplies",
      description: "Save today",
      expiresAt: null,
    }],
  });

  if (withoutExpiry.success || !withoutExpiryValue.success) {
    throw new Error("Expected offers to retain their expiry field");
  }
});

Deno.test("restores conversation turns in chronological user-assistant order", () => {
  const messages = conversationTurnsToMessages([
    { user_message: "Second question", assistant_message: "Second answer" },
    { user_message: "First question", assistant_message: "First answer" },
  ]);
  if (
    messages.map(({ role, content }) => `${role}:${content}`).join("|") !==
      "user:First question|assistant:First answer|user:Second question|assistant:Second answer"
  ) {
    throw new Error("Expected recent turns to be restored chronologically");
  }
});
