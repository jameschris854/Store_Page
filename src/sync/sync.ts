import { getSupabaseClient } from "./supabase";
import type { googlePlaceDetailsRes } from "../types/googlePlaceDetailsRes";
import { toOffer } from "../types/database";
import type { Offer } from "../types/offer";
import type { Announcement } from "../types/announcement";
import { Http } from "./http";

const offerFields = "id,title,description,expiresAt";

let placeDataCache: googlePlaceDetailsRes | null = null;

export async function getPlaceData(): Promise<googlePlaceDetailsRes> {
  if (placeDataCache) return placeDataCache;

  const data = await new Http(getSupabaseClient()).get<googlePlaceDetailsRes>(
    "place-details",
  );
  if (!data) throw new Error("The place-details function returned no data");

  placeDataCache = data;
  return data;
}

export async function getOffers(): Promise<Offer[]> {
  const { data, error } = await getSupabaseClient()
    .from("Offers")
    .select(offerFields)
    .eq("type", "offer")
    .order("created_at", { ascending: false });

  if (error) throw error;

  const now = Date.now();
  return data
    .filter((row) => row.expiresAt === null || Date.parse(row.expiresAt) > now)
    .map(toOffer);
}

export async function getAnnouncements(): Promise<Announcement[]> {
  const { data, error } = await getSupabaseClient()
    .from("Offers")
    .select("id,title,description")
    .eq("type", "announcement")
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data.map((row) => ({
    id: String(row.id),
    title: row.title,
    description: row.description ?? "",
  }));
}
