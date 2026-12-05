import {
  forwardToOfferAdmin,
  getOfferAdminFailureMessage,
  OfferAdminRequestError,
} from "../forward.ts";

Deno.test("explains offer admin rate limits", () => {
  const message = getOfferAdminFailureMessage(
    new OfferAdminRequestError("rate_limited"),
  );
  if (!message.includes("rate limit") || !message.includes("wait a bit")) {
    throw new Error("Expected a helpful rate-limit diagnostic");
  }
});

Deno.test("explains offer admin timeouts and availability failures", () => {
  const timeoutMessage = getOfferAdminFailureMessage(
    new DOMException("Signal timed out", "TimeoutError"),
  );
  const unavailableMessage = getOfferAdminFailureMessage(
    new OfferAdminRequestError("unavailable"),
  );
  if (
    !timeoutMessage.includes("too long") ||
    !unavailableMessage.includes("temporarily unavailable")
  ) {
    throw new Error("Expected actionable AI failure diagnostics");
  }
});

Deno.test("does not expose raw internal errors to WhatsApp", () => {
  const message = getOfferAdminFailureMessage(
    new Error("provider token secret was rejected"),
  );
  if (message.includes("provider token secret")) {
    throw new Error("Expected internal error details to remain private");
  }
});

Deno.test("forwards WhatsApp approval button IDs and parses structured replies", async () => {
  const previousUrl = Deno.env.get("SUPABASE_URL");
  const previousKeys = Deno.env.get("SB_SECRET_KEYS");
  Deno.env.set("SUPABASE_URL", "https://supabase.example");
  Deno.env.set(
    "SB_SECRET_KEYS",
    JSON.stringify({ whatsapp_forward: "test-key" }),
  );
  let requestUrl = "";
  let requestInit: RequestInit | undefined;

  try {
    const reply = await forwardToOfferAdmin(
      "Publish",
      "123456789",
      "publish:123e4567-e89b-42d3-a456-426614174000",
      async (input, init) => {
        requestUrl = String(input);
        requestInit = init;
        return new Response(
          JSON.stringify({
            message: "Published",
            buttons: [{
              id: "cancel:123e4567-e89b-42d3-a456-426614174000",
              title: "Cancel",
            }],
          }),
          { status: 200 },
        );
      },
    );
    const headers = new Headers(requestInit?.headers);
    if (
      requestUrl !== "https://supabase.example/functions/v1/offer-admin" ||
      headers.get("x-whatsapp-button-id") !==
        "publish:123e4567-e89b-42d3-a456-426614174000" ||
      reply.message !== "Published" ||
      reply.buttons?.[0]?.title !== "Cancel"
    ) {
      throw new Error(
        "Expected approval actions and structured replies to pass through",
      );
    }
  } finally {
    if (previousUrl === undefined) Deno.env.delete("SUPABASE_URL");
    else Deno.env.set("SUPABASE_URL", previousUrl);
    if (previousKeys === undefined) Deno.env.delete("SB_SECRET_KEYS");
    else Deno.env.set("SB_SECRET_KEYS", previousKeys);
  }
});
