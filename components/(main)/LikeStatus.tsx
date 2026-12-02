"use client";

import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import LikeButtonIcon from "@/features/template/components/LikeButtonIcon";

export function LikeStatus({ templateId }: { templateId: string }) {
  const { data: session, status } = useSession();

  const { data: isLiked, isLoading } = useQuery({
    queryKey: ["templateLike", templateId],
    queryFn: async () => {
      if (!session?.user?.id) return false;

      // 로그인 사용자만 조회하므로 Supabase 클라이언트는 필요할 때 불러온다 (초기 번들에서 제외)
      const { createClient } = await import("@/utils/supabase/client");
      const { data, error } = await createClient()
        .from("likes")
        .select("*")
        .match({ user_id: session.user.id, template_id: templateId })
        .maybeSingle();

      if (error) return false;
      return !!data;
    },
    enabled: status === "authenticated", 
    staleTime: 1000 * 60 * 5,
  });

  return (
    <div className="flex items-center">
      <LikeButtonIcon isLiked={!!isLiked} isPending={status === "loading" || isLoading} />
    </div>
  );
}