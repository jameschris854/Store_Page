import { groq } from "@ai-sdk/groq";
import { generateObject } from "ai";
import { z } from "zod";
import { requiredEnv } from "./utils/helper.ts";
import {
  getPendingAction,
  type PendingAction,
  type PendingActionRecord,
  replacePendingAction,
} from "./database/sync.ts";

export type ApprovalButton = {
  id: string;
  title: string;
};

type DisplayItem = {
  title: string;
  description: string | null;
  expiresAt?: string | null;
};

const maxPreviewLength = 3_500;

function getDisplayItems(pending: PendingActionRecord): DisplayItem[] {
  const { action, snapshot } = pending;
  if (action.operation === "create") {
    return action.records;
  }

  if (!snapshot) throw new Error("The draft is missing its review snapshot");
  if (action.operation === "delete") return snapshot;

  const snapshotById = new Map(
    snapshot.map((record) => [record.id, record]),
  );
  return action.updates.map((update) => {
    const current = snapshotById.get(update.id);
    if (!current) {
      throw new Error(`The draft record ${update.id} was not found`);
    }
    return { ...current, ...update };
  });
}

function wrapText(value: string, width = 58): string[] {
  const words = value.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (words.length === 0) return [""];

  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (line && line.length + word.length + 1 > width) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function frameLines(lines: string[]): string[] {
  return lines.map((line) => `│  ${line}`);
}

export function formatPendingActionPreview(
  pending: PendingActionRecord,
): string {
  const contentName = pending.action.contentType === "offer"
    ? "OFFER"
    : "ANNOUNCEMENT";
  const operationName = pending.action.operation.toUpperCase();
  const items = getDisplayItems(pending);
  const lines = [
    `╭────── IJS STATIONERY · ${contentName} ──────╮`,
    `│  ${operationName} DRAFT · ${items.length} item(s)`,
    "├────────────────────────────────────────────",
  ];

  items.forEach((item, index) => {
    if (index > 0) lines.push("├────────────────────────────────────────────");
    lines.push(...frameLines(wrapText(`${index + 1}. ${item.title}`)));
    if (item.description) {
      lines.push(
        ...frameLines(wrapText(item.description).map((line) => `  ${line}`)),
      );
    }
    if (pending.action.contentType === "offer") {
      const expiry = item.expiresAt
        ? new Date(item.expiresAt).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Kolkata",
        })
        : "No expiry";
      lines.push(...frameLines([`Valid until: ${expiry}`]));
    }
  });

  lines.push("╰────────────────────────────────────────────╯");
  lines.push("");
  lines.push("Draft only — nothing is live yet.");
  lines.push(
    pending.action.operation === "delete"
      ? "Tap Delete to confirm, or Cancel."
      : "Tap Publish, Improve text, or Cancel.",
  );

  const preview = lines.join("\n");
  if (preview.length > maxPreviewLength) {
    throw new Error(
      "This batch is too large to preview in WhatsApp. Please prepare fewer items at a time.",
    );
  }
  return preview;
}

export function getApprovalButtons(
  pending: PendingActionRecord,
): ApprovalButton[] {
  const actionId = pending.draftId;
  if (pending.state === "editing") {
    return [
      { id: `keep:${actionId}`, title: "Keep draft" },
      { id: `cancel:${actionId}`, title: "Cancel" },
    ];
  }

  if (pending.action.operation === "delete") {
    return [
      { id: `publish:${actionId}`, title: "Delete" },
      { id: `cancel:${actionId}`, title: "Cancel" },
    ];
  }

  return [
    { id: `publish:${actionId}`, title: "Publish" },
    { id: `improve:${actionId}`, title: "Improve text" },
    { id: `cancel:${actionId}`, title: "Cancel" },
  ];
}

export function parseApprovalButtonId(
  value: string | null,
):
  | { action: "publish" | "improve" | "cancel" | "keep"; draftId: string }
  | null {
  const match = value?.match(
    /^(publish|improve|cancel|keep):([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i,
  );
  if (!match) return null;
  return {
    action: match[1].toLowerCase() as "publish" | "improve" | "cancel" | "keep",
    draftId: match[2],
  };
}

function getRefinableItems(pending: PendingActionRecord): DisplayItem[] {
  if (pending.action.operation === "delete") {
    throw new Error("Deleted content has no text to improve");
  }
  return getDisplayItems(pending);
}

function applyRefinedCopy(
  action: PendingAction,
  copy: Array<{ title: string; description: string | null }>,
): PendingAction {
  if (action.operation === "create" && action.contentType === "offer") {
    return {
      ...action,
      records: action.records.map((record, index) => ({
        ...record,
        ...copy[index],
      })),
    };
  }
  if (action.operation === "create" && action.contentType === "announcement") {
    return {
      ...action,
      records: action.records.map((record, index) => ({
        ...record,
        ...copy[index],
      })),
    };
  }
  if (action.operation === "update" && action.contentType === "offer") {
    return {
      ...action,
      updates: action.updates.map((update, index) => ({
        ...update,
        ...copy[index],
      })),
    };
  }
  if (action.operation === "update" && action.contentType === "announcement") {
    return {
      ...action,
      updates: action.updates.map((update, index) => ({
        ...update,
        ...copy[index],
      })),
    };
  }
  return action;
}

export async function refinePendingDraft(
  database: Parameters<typeof getPendingAction>[0],
  sessionId: string,
  message: string,
): Promise<PendingActionRecord | null> {
  const pending = await getPendingAction(database, sessionId);
  if (!pending || pending.state !== "editing") return null;
  const items = getRefinableItems(pending);

  const copySchema = z.object({
    items: z.array(
      z.object({
        title: z.string().trim().min(1).max(120),
        description: z.string().max(2_000).nullable(),
      }).strict(),
    ).length(items.length),
  }).strict();
  const result = await generateObject({
    model: groq(requiredEnv("GROQ_MODEL")),
    schema: copySchema,
    maxOutputTokens: 700,
    temperature: 0.2,
    system:
      "Improve only the wording of the supplied title and description according to the user's request. Preserve every fact, product, amount, discount, date, condition, availability statement, and meaning exactly. Do not add claims or alter facts. Do not change null descriptions. Return the same number of items in the same order. Only return the requested structured output.",
    prompt: JSON.stringify({
      requestedStyle: message,
      items: items.map(({ title, description }) => ({ title, description })),
    }),
  });

  const refinedCopy = result.object.items.map((item, index) => {
    if (items[index].description !== null && item.description === null) {
      throw new Error("The wording revision removed an existing description");
    }
    return {
      title: item.title,
      description: items[index].description === null ? null : item.description,
    };
  });
  const revisedAction = applyRefinedCopy(pending.action, refinedCopy);
  formatPendingActionPreview({ ...pending, action: revisedAction });
  return await replacePendingAction(
    database,
    sessionId,
    pending.draftId,
    revisedAction,
  );
}

export function describePublishedAction(
  result: Record<string, unknown>,
): string {
  if (result.status !== "applied") {
    return typeof result.message === "string"
      ? result.message
      : "This draft could not be published. Please review it again.";
  }
  const operation = result.operation;
  const contentType = result.contentType === "announcement"
    ? "announcement"
    : "offer";
  const count = typeof result.count === "number" ? result.count : 1;
  if (operation === "delete") {
    return `Confirmed — ${count} ${contentType}${
      count === 1 ? "" : "s"
    } deleted.`;
  }
  if (operation === "update") {
    return `Confirmed — ${count} ${contentType}${
      count === 1 ? "" : "s"
    } updated and published.`;
  }
  return `Confirmed — ${count} ${contentType}${
    count === 1 ? "" : "s"
  } published on the website.`;
}
