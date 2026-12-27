import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { userDb } from "./supabase";
import { mergeSettings } from "./settings";

/** The signed-in team member, or a trip to the login page. */
export const staff = cache(async () => {
  const db = await userDb();
  const { data } = await db.auth.getUser();
  if (!data.user) redirect("/login");
  const { data: me } = await db.from("profiles").select("id,email,name,role,active").eq("id", data.user.id).maybeSingle();
  if (!me?.active) redirect("/login?off=1");
  return { db, me: me as { id: string; email: string; name: string; role: "owner" | "member"; active: boolean }, owner: me.role === "owner" };
});
export const loadSettings = cache(async () => {
  const { db } = await staff();
  const { data, error } = await db.from("settings").select("data").eq("id", 1).single();
  if (error) throw new Error(error.message);
  return mergeSettings(data.data);
});
