"use client";

import { useDispatch, useSelector } from "react-redux";
import { useSession } from "next-auth/react";
import { updateUserName } from "@/features/profile/actions";
import { setCredentials } from "@/store/slices/userSlice";
import { RootState } from "@/store/store";

export function useUserUpdate() {
  const { update } = useSession();
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state: RootState) => state.user);

  const updateName = async (newName: string) => {
    if (!userInfo?.id || !newName.trim() || newName === userInfo.name) return;

    try {
      await updateUserName(newName);

      await update({ name: newName });
      dispatch(setCredentials({ ...userInfo, name: newName }));
      
      return { success: true };
    } catch (err) {
      console.error(err);
      return { success: false, error: err };
    }
  };

  // DB 반영은 useImageUpdate의 서버 액션에서 끝나므로 세션과 스토어만 동기화
  const updateImage = async (newUrl: string | null) => {
    if (!userInfo?.id) return;

    try {
      await update({ image: newUrl });
      dispatch(setCredentials({ ...userInfo, image: newUrl }));
      
      return { success: true };
    } catch (err) {
      console.error(err);
      return { success: false, error: err };
    }
  };

  return { updateName, updateImage };
}