type WhatsAppReplyConfig = {
  accessToken: string;
  phoneNumberId: string;
};

export type WhatsAppReplyButton = {
  id: string;
  title: string;
};

type Fetcher = typeof fetch;

export async function sendWhatsAppReply(
  recipientId: string,
  message: string,
  config: WhatsAppReplyConfig,
  fetcher: Fetcher = fetch,
  buttons: WhatsAppReplyButton[] = [],
): Promise<void> {
  if (
    buttons.length > 3 ||
    buttons.some((button) =>
      !button.id ||
      button.id.length > 256 ||
      !button.title ||
      button.title.length > 20
    )
  ) {
    throw new Error("WhatsApp reply buttons are invalid");
  }

  const body = buttons.length === 0
    ? {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: `+${recipientId}`,
      type: "text",
      text: { body: message },
    }
    : {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: `+${recipientId}`,
      type: "interactive",
      interactive: {
        type: "button",
        body: { text: message },
        action: {
          buttons: buttons.map(({ id, title }) => ({
            type: "reply",
            reply: { id, title },
          })),
        },
      },
    };

  const response = await fetcher(
    `https://graph.facebook.com/v26.0/${
      encodeURIComponent(config.phoneNumberId)
    }/messages`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${config.accessToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    },
  );

  if (!response.ok) {
    throw new Error(`Meta WhatsApp API returned HTTP ${response.status}`);
  }
}
