"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createClient } from "@/utils/supabase/server";

const PROFILE_BUCKET = "profile-images";

async function requireUserId() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) throw new Error("로그인이 필요합니다.");
  return session.user.id;
}

// 현재 프로필 이미지가 우리 스토리지 파일이면 삭제 (구글 기본 이미지는 그대로 둔다)
async function removeStoredImage(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const { data: user } = await supabase
    .from("users")
    .select("image")
    .eq("id", userId)
    .single();

  const currentImageUrl: string | null = user?.image ?? null;
  if (!currentImageUrl?.includes(PROFILE_BUCKET)) return;

  const fileName = currentImageUrl.split("/").pop()?.split("?")[0];
  if (!fileName) return;

  const { error } = await supabase.storage.from(PROFILE_BUCKET).remove([fileName]);
  if (error) throw error;
}

export async function updateUserName(newName: string) {
  const userId = await requireUserId();
  const supabase = await createClient();

  const { error } = await supabase
    .from("users")
    .update({ name: newName })
    .eq("id", userId);
  if (error) throw error;
}

export async function uploadProfileImage(formData: FormData): Promise<string> {
  const userId = await requireUserId();
  const file = formData.get("file");
  if (!(file instanceof File)) throw new Error("파일이 없습니다.");

  const supabase = await createClient();
  await removeStoredImage(supabase, userId);

  const fileExt = file.name.split(".").pop();
  const fileName = `${userId}-${Date.now()}.${fileExt}`;
  const { error: uploadError } = await supabase.storage
    .from(PROFILE_BUCKET)
    .upload(fileName, file);
  if (uploadError) throw uploadError;

  const { data: { publicUrl } } = supabase.storage
    .from(PROFILE_BUCKET)
    .getPublicUrl(fileName);

  const { error } = await supabase
    .from("users")
    .update({ image: publicUrl })
    .eq("id", userId);
  if (error) throw error;

  return publicUrl;
}

export async function removeProfileImage() {
  const userId = await requireUserId();
  const supabase = await createClient();

  await removeStoredImage(supabase, userId);

  const { error } = await supabase
    .from("users")
    .update({ image: null })
    .eq("id", userId);
  if (error) throw error;
}

export async function deleteAccount() {
  const userId = await requireUserId();
  const supabase = await createClient();

  const { error } = await supabase
    .from("users")
    .delete()
    .eq("id", userId);
  if (error) throw error;
}
