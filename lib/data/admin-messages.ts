import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ADMIN_PAGE_SIZE } from "@/lib/data/admin-moderation";
import { CONTACT_TOPICS, type ContactTopic } from "@/lib/validation/contact";

export type AdminMessageStatus = "open" | "handled";
export type AdminMessage = {
  id: string; name: string; email: string; topic: ContactTopic; message: string;
  status: AdminMessageStatus; createdAt: string; handledAt: string | null;
};

export function parseMessageStatus(value: unknown): AdminMessageStatus {
  return value === "handled" ? "handled" : "open";
}

export async function getAdminMessages(client: SupabaseClient, page: number, status: AdminMessageStatus) {
  const { count, error: countError } = await client.from("contact_messages")
    .select("id", { count: "exact", head: true }).eq("status", status);
  if (countError) throw new Error("Could not load messages.");
  const total = count ?? 0;
  const { data, error } = await client.from("contact_messages")
    .select("id,sender_name,sender_email,topic,message,status,created_at,handled_at")
    .eq("status", status)
    .order("created_at", { ascending: status === "open" }).order("id", { ascending: true })
    .range((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE - 1);
  if (error) throw new Error("Could not load messages.");
  const items: AdminMessage[] = (data ?? []).map(row => ({
    id: row.id, name: row.sender_name, email: row.sender_email,
    topic: CONTACT_TOPICS.includes(row.topic) ? row.topic : "other",
    message: row.message, status: row.status, createdAt: row.created_at, handledAt: row.handled_at,
  }));
  return { items, total, page, totalPages: Math.ceil(total / ADMIN_PAGE_SIZE), status };
}
