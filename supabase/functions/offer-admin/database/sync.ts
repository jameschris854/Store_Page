import type { SupabaseClient } from "@supabase/supabase-js";

export type Offer = {
  id: number;
  title: string;
  description: string | null;
  expiresAt: string | null;
};

export type NewOffer = Omit<Offer, "id">;

export type Announcement = {
  id: number;
  title: string;
  description: string | null;
};

export type NewAnnouncement = Omit<Announcement, "id">;

export type OfferUpdate = {
  id: number;
  title?: string;
  description?: string | null;
  expiresAt?: string | null;
};

export type AnnouncementUpdate = {
  id: number;
  title?: string;
  description?: string | null;
};

export type OfferContentType = "offer" | "announcement";

export type PendingAction =
  | {
    operation: "create";
    contentType: "offer";
    records: NewOffer[];
  }
  | {
    operation: "create";
    contentType: "announcement";
    records: NewAnnouncement[];
  }
  | {
    operation: "update";
    contentType: "offer";
    updates: OfferUpdate[];
  }
  | {
    operation: "update";
    contentType: "announcement";
    updates: AnnouncementUpdate[];
  }
  | {
    operation: "delete";
    contentType: OfferContentType;
    ids: number[];
  };

export type PendingActionRecord = {
  sessionId: string;
  draftId: string;
  action: PendingAction;
  snapshot: Offer[] | Announcement[] | null;
  state: "pending" | "editing";
  expiresAt: string;
};

export type ConversationMessage = {
  role: "user" | "assistant";
  content: string;
};

export type ConversationTurn = {
  user_message: string;
  assistant_message: string;
};

const pageSize = 500;
const maxBulkOffers = 100;
const maxConversationTurns = 20;
const pendingActionLifetimeMs = 30 * 60 * 1000;

export function conversationTurnsToMessages(
  turns: ConversationTurn[],
): ConversationMessage[] {
  return [...turns].reverse().flatMap((turn) => [
    { role: "user" as const, content: turn.user_message },
    { role: "assistant" as const, content: turn.assistant_message },
  ]);
}

export async function getAllOffers(client: SupabaseClient): Promise<Offer[]> {
  const offers: Offer[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await client
      .from("Offers")
      .select("id,title,description,expiresAt")
      .eq("type", "offer")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + pageSize - 1);
    if (error) throw error;
    if (!data) throw new Error("Offers query returned no data");

    offers.push(...data as Offer[]);
    if (data.length < pageSize) return offers;
    offset += data.length;
  }
}

export async function createBulkOffers(
  client: SupabaseClient,
  offers: NewOffer[],
): Promise<Offer[]> {
  if (offers.length === 0 || offers.length > maxBulkOffers) {
    throw new Error(`Create between 1 and ${maxBulkOffers} offers at a time`);
  }

  const { data, error } = await client
    .from("Offers")
    .insert(offers.map((offer) => ({ ...offer, type: "offer" })))
    .select("id,title,description,expiresAt");
  if (error) throw error;
  if (!data) throw new Error("Offer creation returned no data");
  return data as Offer[];
}

export async function updateBulkOffers(
  client: SupabaseClient,
  updates: OfferUpdate[],
): Promise<Offer[]> {
  if (updates.length === 0 || updates.length > maxBulkOffers) {
    throw new Error(`Update between 1 and ${maxBulkOffers} offers at a time`);
  }
  if (
    updates.some((update) =>
      !Number.isSafeInteger(update.id) ||
      !("title" in update || "description" in update || "expiresAt" in update)
    )
  ) {
    throw new Error("Each offer update needs an ID and at least one field");
  }

  return await Promise.all(
    updates.map(async ({ id, ...fields }) => {
      const { data, error } = await client
        .from("Offers")
        .update(fields)
        .eq("id", id)
        .eq("type", "offer")
        .select("id,title,description,expiresAt")
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error(`Offer ${id} was not found`);
      return data as Offer;
    }),
  );
}

export async function deleteBulkOffers(
  client: SupabaseClient,
  ids: number[],
): Promise<Offer[]> {
  const uniqueIds = [...new Set(ids)];
  if (
    uniqueIds.length === 0 ||
    uniqueIds.length > maxBulkOffers ||
    uniqueIds.some((id) => !Number.isSafeInteger(id) || id <= 0)
  ) {
    throw new Error(`Delete between 1 and ${maxBulkOffers} valid offer IDs`);
  }

  const { data: existingOffers, error: lookupError } = await client
    .from("Offers")
    .select("id")
    .eq("type", "offer")
    .in("id", uniqueIds);
  if (lookupError) throw lookupError;
  if (!existingOffers || existingOffers.length !== uniqueIds.length) {
    throw new Error("One or more offers were not found; nothing was deleted");
  }

  const { data, error } = await client
    .from("Offers")
    .delete()
    .eq("type", "offer")
    .in("id", uniqueIds)
    .select("id,title,description,expiresAt");
  if (error) throw error;
  if (!data) throw new Error("Offer deletion returned no data");
  return data as Offer[];
}

export async function getAllAnnouncements(
  client: SupabaseClient,
): Promise<Announcement[]> {
  const announcements: Announcement[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await client
      .from("Offers")
      .select("id,title,description")
      .eq("type", "announcement")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + pageSize - 1);
    if (error) throw error;
    if (!data) throw new Error("Announcements query returned no data");

    announcements.push(...data as Announcement[]);
    if (data.length < pageSize) return announcements;
    offset += data.length;
  }
}

export async function createBulkAnnouncements(
  client: SupabaseClient,
  announcements: NewAnnouncement[],
): Promise<Announcement[]> {
  if (announcements.length === 0 || announcements.length > maxBulkOffers) {
    throw new Error(
      `Create between 1 and ${maxBulkOffers} announcements at a time`,
    );
  }

  const { data, error } = await client
    .from("Offers")
    .insert(
      announcements.map((announcement) => ({
        ...announcement,
        expiresAt: null,
        type: "announcement",
      })),
    )
    .select("id,title,description");
  if (error) throw error;
  if (!data) throw new Error("Announcement creation returned no data");
  return data as Announcement[];
}

export async function updateBulkAnnouncements(
  client: SupabaseClient,
  updates: AnnouncementUpdate[],
): Promise<Announcement[]> {
  if (updates.length === 0 || updates.length > maxBulkOffers) {
    throw new Error(
      `Update between 1 and ${maxBulkOffers} announcements at a time`,
    );
  }
  if (
    updates.some((update) =>
      !Number.isSafeInteger(update.id) ||
      !("title" in update || "description" in update)
    )
  ) {
    throw new Error(
      "Each announcement update needs an ID and at least one field",
    );
  }

  return await Promise.all(
    updates.map(async ({ id, ...fields }) => {
      const { data, error } = await client
        .from("Offers")
        .update(fields)
        .eq("id", id)
        .eq("type", "announcement")
        .select("id,title,description")
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error(`Announcement ${id} was not found`);
      return data as Announcement;
    }),
  );
}

export async function deleteBulkAnnouncements(
  client: SupabaseClient,
  ids: number[],
): Promise<Announcement[]> {
  const uniqueIds = [...new Set(ids)];
  if (
    uniqueIds.length === 0 ||
    uniqueIds.length > maxBulkOffers ||
    uniqueIds.some((id) => !Number.isSafeInteger(id) || id <= 0)
  ) {
    throw new Error(
      `Delete between 1 and ${maxBulkOffers} valid announcement IDs`,
    );
  }

  const { data: existingAnnouncements, error: lookupError } = await client
    .from("Offers")
    .select("id")
    .eq("type", "announcement")
    .in("id", uniqueIds);
  if (lookupError) throw lookupError;
  if (
    !existingAnnouncements || existingAnnouncements.length !== uniqueIds.length
  ) {
    throw new Error(
      "One or more announcements were not found; nothing was deleted",
    );
  }

  const { data, error } = await client
    .from("Offers")
    .delete()
    .eq("type", "announcement")
    .in("id", uniqueIds)
    .select("id,title,description");
  if (error) throw error;
  if (!data) throw new Error("Announcement deletion returned no data");
  return data as Announcement[];
}

export async function getConversationHistory(
  client: SupabaseClient,
  sessionId: string,
): Promise<ConversationMessage[]> {
  const { data, error } = await client
    .from("offer_admin_turns")
    .select("user_message,assistant_message")
    .eq("session_id", sessionId)
    .order("id", { ascending: false })
    .limit(maxConversationTurns);
  if (error) throw error;
  if (!data) throw new Error("Conversation history returned no data");

  return conversationTurnsToMessages(data);
}

export async function saveConversationTurn(
  client: SupabaseClient,
  sessionId: string,
  userMessage: string,
  assistantMessage: string,
): Promise<void> {
  const { error } = await client.rpc("offer_admin_save_turn", {
    p_session_id: sessionId,
    p_user_message: userMessage,
    p_assistant_message: assistantMessage,
  });
  if (error) throw error;
}

async function getOfferSnapshots(
  client: SupabaseClient,
  contentType: OfferContentType,
  ids: number[],
): Promise<Offer[] | Announcement[]> {
  const uniqueIds = [...new Set(ids)];
  if (
    uniqueIds.length === 0 ||
    uniqueIds.length > maxBulkOffers ||
    uniqueIds.some((id) => !Number.isSafeInteger(id) || id <= 0)
  ) {
    throw new Error("Provide valid record IDs for review");
  }

  let rows: Offer[] | Announcement[];
  if (contentType === "offer") {
    const { data, error } = await client
      .from("Offers")
      .select("id,title,description,expiresAt")
      .eq("type", "offer")
      .in("id", uniqueIds);
    if (error) throw error;
    if (!data || data.length !== uniqueIds.length) {
      throw new Error(`One or more ${contentType}s were not found`);
    }
    rows = data as Offer[];
  } else {
    const { data, error } = await client
      .from("Offers")
      .select("id,title,description")
      .eq("type", "announcement")
      .in("id", uniqueIds);
    if (error) throw error;
    if (!data || data.length !== uniqueIds.length) {
      throw new Error(`One or more ${contentType}s were not found`);
    }
    rows = data as Announcement[];
  }

  const rowsById = new Map(rows.map((row) => [row.id, row]));
  return uniqueIds.map((id) => {
    const row = rowsById.get(id);
    if (!row) throw new Error(`Record ${id} was not found`);
    return row;
  });
}

async function savePendingAction(
  client: SupabaseClient,
  sessionId: string,
  action: PendingAction,
  snapshot: Offer[] | Announcement[] | null,
): Promise<PendingActionRecord> {
  const draftId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + pendingActionLifetimeMs)
    .toISOString();
  const { data, error } = await client
    .from("offer_admin_pending_actions")
    .upsert({
      session_id: sessionId,
      draft_id: draftId,
      action,
      snapshot,
      state: "pending",
      expires_at: expiresAt,
    }, { onConflict: "session_id" })
    .select("session_id,draft_id,action,snapshot,state,expires_at")
    .single();
  if (error) throw error;
  if (!data) throw new Error("Could not save the pending content draft");

  return {
    sessionId: data.session_id,
    draftId: data.draft_id,
    action: data.action as PendingAction,
    snapshot: data.snapshot as Offer[] | Announcement[] | null,
    state: data.state as PendingActionRecord["state"],
    expiresAt: data.expires_at,
  };
}

export async function stageCreateOffers(
  client: SupabaseClient,
  sessionId: string,
  records: NewOffer[],
): Promise<PendingActionRecord> {
  if (records.length === 0 || records.length > maxBulkOffers) {
    throw new Error(`Prepare between 1 and ${maxBulkOffers} offers at a time`);
  }
  return await savePendingAction(
    client,
    sessionId,
    { operation: "create", contentType: "offer", records },
    null,
  );
}

export async function stageCreateAnnouncements(
  client: SupabaseClient,
  sessionId: string,
  records: NewAnnouncement[],
): Promise<PendingActionRecord> {
  if (records.length === 0 || records.length > maxBulkOffers) {
    throw new Error(
      `Prepare between 1 and ${maxBulkOffers} announcements at a time`,
    );
  }
  return await savePendingAction(
    client,
    sessionId,
    { operation: "create", contentType: "announcement", records },
    null,
  );
}

export async function stageUpdateOffers(
  client: SupabaseClient,
  sessionId: string,
  updates: OfferUpdate[],
): Promise<PendingActionRecord> {
  if (updates.length === 0 || updates.length > maxBulkOffers) {
    throw new Error(`Prepare between 1 and ${maxBulkOffers} offer updates`);
  }
  if (new Set(updates.map(({ id }) => id)).size !== updates.length) {
    throw new Error("Each offer can only appear once in an update");
  }
  const snapshot = await getOfferSnapshots(
    client,
    "offer",
    updates.map(({ id }) => id),
  ) as Offer[];
  return await savePendingAction(
    client,
    sessionId,
    { operation: "update", contentType: "offer", updates },
    snapshot,
  );
}

export async function stageUpdateAnnouncements(
  client: SupabaseClient,
  sessionId: string,
  updates: AnnouncementUpdate[],
): Promise<PendingActionRecord> {
  if (updates.length === 0 || updates.length > maxBulkOffers) {
    throw new Error(
      `Prepare between 1 and ${maxBulkOffers} announcement updates`,
    );
  }
  if (new Set(updates.map(({ id }) => id)).size !== updates.length) {
    throw new Error("Each announcement can only appear once in an update");
  }
  const snapshot = await getOfferSnapshots(
    client,
    "announcement",
    updates.map(({ id }) => id),
  ) as Announcement[];
  return await savePendingAction(
    client,
    sessionId,
    { operation: "update", contentType: "announcement", updates },
    snapshot,
  );
}

export async function stageDeleteOffers(
  client: SupabaseClient,
  sessionId: string,
  ids: number[],
): Promise<PendingActionRecord> {
  const snapshot = await getOfferSnapshots(client, "offer", ids);
  return await savePendingAction(
    client,
    sessionId,
    { operation: "delete", contentType: "offer", ids: [...new Set(ids)] },
    snapshot,
  );
}

export async function stageDeleteAnnouncements(
  client: SupabaseClient,
  sessionId: string,
  ids: number[],
): Promise<PendingActionRecord> {
  const snapshot = await getOfferSnapshots(client, "announcement", ids);
  return await savePendingAction(
    client,
    sessionId,
    {
      operation: "delete",
      contentType: "announcement",
      ids: [...new Set(ids)],
    },
    snapshot,
  );
}

export async function getPendingAction(
  client: SupabaseClient,
  sessionId: string,
): Promise<PendingActionRecord | null> {
  const { data, error } = await client
    .from("offer_admin_pending_actions")
    .select("session_id,draft_id,action,snapshot,state,expires_at")
    .eq("session_id", sessionId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  if (Date.parse(data.expires_at) <= Date.now()) {
    const { error: deleteError } = await client
      .from("offer_admin_pending_actions")
      .delete()
      .eq("session_id", sessionId)
      .eq("draft_id", data.draft_id);
    if (deleteError) throw deleteError;
    return null;
  }

  return {
    sessionId: data.session_id,
    draftId: data.draft_id,
    action: data.action as PendingAction,
    snapshot: data.snapshot as Offer[] | Announcement[] | null,
    state: data.state as PendingActionRecord["state"],
    expiresAt: data.expires_at,
  };
}

export async function setPendingActionState(
  client: SupabaseClient,
  sessionId: string,
  draftId: string,
  fromState: PendingActionRecord["state"],
  toState: PendingActionRecord["state"],
): Promise<PendingActionRecord | null> {
  const { data, error } = await client
    .from("offer_admin_pending_actions")
    .update({ state: toState })
    .eq("session_id", sessionId)
    .eq("draft_id", draftId)
    .eq("state", fromState)
    .select("session_id,draft_id,action,snapshot,state,expires_at")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  return {
    sessionId: data.session_id,
    draftId: data.draft_id,
    action: data.action as PendingAction,
    snapshot: data.snapshot as Offer[] | Announcement[] | null,
    state: data.state as PendingActionRecord["state"],
    expiresAt: data.expires_at,
  };
}

export async function replacePendingAction(
  client: SupabaseClient,
  sessionId: string,
  draftId: string,
  action: PendingAction,
): Promise<PendingActionRecord | null> {
  const nextDraftId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + pendingActionLifetimeMs)
    .toISOString();
  const { data, error } = await client
    .from("offer_admin_pending_actions")
    .update({
      draft_id: nextDraftId,
      action,
      state: "pending",
      expires_at: expiresAt,
    })
    .eq("session_id", sessionId)
    .eq("draft_id", draftId)
    .eq("state", "editing")
    .select("session_id,draft_id,action,snapshot,state,expires_at")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  return {
    sessionId: data.session_id,
    draftId: data.draft_id,
    action: data.action as PendingAction,
    snapshot: data.snapshot as Offer[] | Announcement[] | null,
    state: data.state as PendingActionRecord["state"],
    expiresAt: data.expires_at,
  };
}

export async function cancelPendingAction(
  client: SupabaseClient,
  sessionId: string,
  draftId: string,
): Promise<boolean> {
  const { data, error } = await client
    .from("offer_admin_pending_actions")
    .delete()
    .eq("session_id", sessionId)
    .eq("draft_id", draftId)
    .select("draft_id");
  if (error) throw error;
  return Boolean(data?.length);
}

export async function publishPendingAction(
  client: SupabaseClient,
  sessionId: string,
  draftId: string,
): Promise<Record<string, unknown>> {
  const { data, error } = await client.rpc("offer_admin_publish_pending", {
    p_session_id: sessionId,
    p_draft_id: draftId,
  });
  if (error) throw error;
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("The approval result was invalid");
  }
  return data as Record<string, unknown>;
}
