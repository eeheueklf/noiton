"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createClient } from "@/utils/supabase/server";

// userId는 클라이언트에서 받지 않고 서버 세션에서 꺼낸다
async function getSessionUserId() {
  const session = await getServerSession(authOptions);
  return session?.user?.id ?? null;
}

export async function getLikedTemplateIds(): Promise<string[]> {
  const userId = await getSessionUserId();
  if (!userId) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("likes")
    .select("template_id")
    .eq("user_id", userId);

  if (error) {
    console.error("Like fetch error:", error);
    return [];
  }
  return data.map((row) => row.template_id);
}

export async function checkIsLiked(templateId: string): Promise<boolean> {
  const userId = await getSessionUserId();
  if (!userId) return false;

  const supabase = await createClient();
  const { data } = await supabase
    .from("likes")
    .select("template_id")
    .match({ user_id: userId, template_id: templateId })
    .maybeSingle();
  return !!data;
}

export async function setLike(templateId: string, nextLiked: boolean) {
  const userId = await getSessionUserId();
  if (!userId) throw new Error("로그인이 필요합니다.");

  const supabase = await createClient();
  const { error } = nextLiked
    ? await supabase.from("likes").insert({ user_id: userId, template_id: templateId })
    : await supabase.from("likes").delete().match({ user_id: userId, template_id: templateId });
  if (error) throw error;
}

export async function incrementDownloadCount(templateId: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("increment_download_count", {
    target_id: templateId,
  });
  if (error) throw error;
}
