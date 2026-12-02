"use client";

import { uploadProfileImage, removeProfileImage as removeProfileImageAction } from "@/features/profile/actions";

export function useImageUpdate() {
  // 스토리지 업로드와 users.image 갱신은 서버에서 처리
  const updateProfileImage = async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);

    try {
      return await uploadProfileImage(formData);
    } catch (err) {
      console.error("이미지 업로드 프로세스 에러:", err);
      throw err;
    }
  };

  const removeProfileImage = async () => {
    try {
      await removeProfileImageAction();
      return null;
    } catch (err) {
      console.error("이미지 제거 에러:", err);
      throw err;
    }
  };

  return { updateProfileImage, removeProfileImage };
}
