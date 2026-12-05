"use client";

import { useSession } from "next-auth/react";
import { updateUserName } from "@/features/profile/actions";

export function useUserUpdate() {
  const { data: session, update } = useSession();
  const userInfo = session?.user;

  const updateName = async (newName: string) => {
    if (!userInfo?.id || !newName.trim() || newName === userInfo.name) return;

    try {
      await updateUserName(newName);

      await update({ name: newName });
      
      return { success: true };
    } catch (err) {
      console.error(err);
      return { success: false, error: err };
    }
  };

  // DB 반영은 useImageUpdate의 서버 액션에서 끝나므로 세션만 동기화
  const updateImage = async (newUrl: string | null) => {
    if (!userInfo?.id) return;

    try {
      await update({ image: newUrl });
      
      return { success: true };
    } catch (err) {
      console.error(err);
      return { success: false, error: err };
    }
  };

  return { updateName, updateImage };
}