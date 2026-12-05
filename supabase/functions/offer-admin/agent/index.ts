import { groq } from "@ai-sdk/groq";
import { generateText, stepCountIs, tool } from "ai";
import {
  type ConversationMessage,
  getAllAnnouncements,
  getAllOffers,
  stageCreateAnnouncements,
  stageCreateOffers,
  stageDeleteAnnouncements,
  stageDeleteOffers,
  stageUpdateAnnouncements,
  stageUpdateOffers,
} from "../database/sync.ts";
import { maxMessageLength, systemPrompt } from "./constants.ts";
import {
  createBulkAnnouncementsSchema,
  createBulkOffersSchema,
  deleteBulkAnnouncementsSchema,
  deleteBulkOffersSchema,
  getAllAnnouncementsSchema,
  getAllOffersSchema,
  updateBulkAnnouncementsSchema,
  updateBulkOffersSchema,
} from "./schema.ts";
import { requiredEnv } from "../utils/helper.ts";
import { summarizeAnnouncements, summarizeOffers } from "./utils.ts";

export async function runAgent(
  message: string,
  database: Parameters<typeof getAllOffers>[0],
  history: ConversationMessage[],
  sessionId: string,
): Promise<string> {
  const result = await generateText({
    model: groq(requiredEnv("GROQ_MODEL")),
    system: systemPrompt,
    messages: [
      ...history,
      { role: "user", content: message.slice(0, maxMessageLength) },
    ],
    tools: {
      get_offers: tool({
        description: "Get all current offers from the database.",
        inputSchema: getAllOffersSchema,
        execute: async () => summarizeOffers(await getAllOffers(database)),
      }),
      get_announcements: tool({
        description: "Get all announcements from the database.",
        inputSchema: getAllAnnouncementsSchema,
        execute: async () =>
          summarizeAnnouncements(await getAllAnnouncements(database)),
      }),
      create_bulk_offers: tool({
        description:
          "Prepare one or more offers as a draft for the admin to review and approve. Never publish directly.",
        inputSchema: createBulkOffersSchema,
        execute: async ({ offers }) => {
          await stageCreateOffers(database, sessionId, offers);
          return "Offer draft prepared. It is not published.";
        },
      }),
      create_bulk_announcements: tool({
        description:
          "Prepare one or more announcements without expiry dates as a draft for the admin to review and approve. Never publish directly.",
        inputSchema: createBulkAnnouncementsSchema,
        execute: async ({ announcements }) => {
          await stageCreateAnnouncements(database, sessionId, announcements);
          return "Announcement draft prepared. It is not published.";
        },
      }),
      update_bulk_offers: tool({
        description:
          "Prepare updates to existing offers as a draft for the admin to review and approve. Use IDs returned by get_offers. Never update directly.",
        inputSchema: updateBulkOffersSchema,
        execute: async ({ updates }) => {
          await stageUpdateOffers(database, sessionId, updates);
          return "Offer update draft prepared. It is not published.";
        },
      }),
      update_bulk_announcements: tool({
        description:
          "Prepare updates to existing announcements as a draft for the admin to review and approve. Use IDs returned by get_announcements. Never update directly.",
        inputSchema: updateBulkAnnouncementsSchema,
        execute: async ({ updates }) => {
          await stageUpdateAnnouncements(database, sessionId, updates);
          return "Announcement update draft prepared. It is not published.";
        },
      }),
      delete_bulk_offers: tool({
        description:
          "Prepare deletion of existing offers for the admin to review and approve. Use IDs returned by get_offers. Never delete directly.",
        inputSchema: deleteBulkOffersSchema,
        execute: async ({ ids }) => {
          await stageDeleteOffers(database, sessionId, ids);
          return "Offer deletion draft prepared. Nothing was deleted.";
        },
      }),
      delete_bulk_announcements: tool({
        description:
          "Prepare deletion of existing announcements for the admin to review and approve. Use IDs returned by get_announcements. Never delete directly.",
        inputSchema: deleteBulkAnnouncementsSchema,
        execute: async ({ ids }) => {
          await stageDeleteAnnouncements(database, sessionId, ids);
          return "Announcement deletion draft prepared. Nothing was deleted.";
        },
      }),
    },
    stopWhen: stepCountIs(6),
  });

  const response = result.text.trim();
  if (!response) throw new Error("Groq returned no response text");
  return response;
}
