export type WhatsAppTextMessage = {
  id: string;
  from: string;
  text: string;
  phoneNumberId: string;
  buttonReplyId?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseWhatsAppTextMessages(
  payload: unknown,
): WhatsAppTextMessage[] {
  if (!isRecord(payload) || payload.object !== "whatsapp_business_account") {
    return [];
  }

  const messages: WhatsAppTextMessage[] = [];
  if (!Array.isArray(payload.entry)) return messages;

  for (const entry of payload.entry) {
    if (!isRecord(entry) || !Array.isArray(entry.changes)) continue;
    for (const change of entry.changes) {
      if (!isRecord(change) || !isRecord(change.value)) continue;
      const metadata = change.value.metadata;
      if (
        !isRecord(metadata) ||
        typeof metadata.phone_number_id !== "string" ||
        metadata.phone_number_id.length === 0
      ) {
        continue;
      }
      const inboundMessages = change.value.messages;
      if (!Array.isArray(inboundMessages)) continue;
      for (const message of inboundMessages) {
        if (!isRecord(message)) continue;
        if (
          message.type === "text" &&
          typeof message.id === "string" &&
          typeof message.from === "string" &&
          isRecord(message.text) &&
          typeof message.text.body === "string"
        ) {
          messages.push({
            id: message.id,
            from: message.from,
            text: message.text.body,
            phoneNumberId: metadata.phone_number_id,
          });
          continue;
        }
        if (
          message.type === "interactive" &&
          typeof message.id === "string" &&
          typeof message.from === "string" &&
          isRecord(message.interactive) &&
          message.interactive.type === "button_reply" &&
          isRecord(message.interactive.button_reply) &&
          typeof message.interactive.button_reply.id === "string" &&
          typeof message.interactive.button_reply.title === "string"
        ) {
          messages.push({
            id: message.id,
            from: message.from,
            text: message.interactive.button_reply.title,
            phoneNumberId: metadata.phone_number_id,
            buttonReplyId: message.interactive.button_reply.id,
          });
        }
      }
    }
  }

  return messages;
}
