"use client";

import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { getLikedTemplateIds } from "@/features/template/actions";
import LikeButtonIcon from "@/features/template/components/LikeButtonIcon";

export function LikeStatus({ templateId }: { templateId: string }) {
  const { status } = useSession();

  // 카드마다 조회하지 않고, 찜한 id 목록을 한 번 받아 모든 카드가 공유
  const { data: likedIds, isLoading } = useQuery({
    queryKey: ["likedTemplateIds"],
    queryFn: () => getLikedTemplateIds(),
    enabled: status === "authenticated",
    staleTime: 1000 * 60 * 5,
  });

  return (
    <div className="flex items-center">
      <LikeButtonIcon isLiked={!!likedIds?.includes(templateId)} isPending={status === "loading" || isLoading} />
    </div>
  );
}
