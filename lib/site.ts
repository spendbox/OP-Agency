import "server-only";
import { cache } from "react";
import { serverDb } from "./supabase";
import { mergeSettings } from "./settings";
import type { Niche, Settings } from "./types";
/** Only the settings that belong on the public website. Price and targets never leave the admin. */
export const publicSettings = cache(async () => {
  const { data, error } = await serverDb().from("settings").select("data").eq("id", 1).single();
  if (error) throw new Error(error.message);
  const s = mergeSettings(data.data);
  const { agency_name, your_name, postal_address, email, phone, booking_url, about, headline, subhead, faq } = s;
  return { agency_name, your_name, postal_address, email, phone, booking_url, about, headline, subhead, faq };
});
export type PublicSettings = Pick<Settings, "agency_name" | "your_name" | "postal_address" | "email" | "phone" | "booking_url" | "about" | "headline" | "subhead" | "faq">;
export const publicNiches = cache(async () => {
  const { data, error } = await serverDb().from("niches").select("id,slug,name,content").eq("published", true).eq("archived", false).order("created_at").order("name");
  if (error) throw new Error(error.message);
  return data as Pick<Niche, "id" | "slug" | "name" | "content">[];
});
