import { useQuery } from "@tanstack/react-query";

import { apiClient, getApiErrorCode } from "@/shared/api";

export interface VideoResultResponse {
  /** 완성된 영상 주소 */
  videoUrl?: string;
  durationSec: number;
  /** 파일명 입력칸에 미리 채울 이름 (분석 때 AI가 추천한 제목). 분석 전이거나 추천 실패면 null */
  suggestedFileName?: string | null;
}

export const videoResultQueryKey = (videoId: string) =>
  ["videos", videoId, "result"] as const;

/** 생성이 끝난 최종 영상 정보. 아직 완성 전이면 서버가 409 VIDEO_NOT_READY */
export function useVideoResult(videoId: string) {
  return useQuery({
    // 완성 전(409)은 다시 시도해도 같으니 바로 실패로 넘긴다
    retry: (count, error) =>
      getApiErrorCode(error) !== "VIDEO_NOT_READY" && count < 1,
    queryKey: videoResultQueryKey(videoId),
    queryFn: async () => {
      const { data } = await apiClient.get<VideoResultResponse>(
        `/videos/${videoId}/result`,
      );
      return data;
    },
  });
}
