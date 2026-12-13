import { replaceEqualDeep, useQuery } from "@tanstack/react-query";

import { apiClient, getApiErrorCode } from "@/shared/api";
import { keepPresignedUrl } from "@/shared/lib";

export interface VideoResultResponse {
  browserIntro?: boolean;
  requiresIntroGeneration?: boolean;
  previewGenerationId?: number | null;
  scenes?: {
    index: number;
    videoUrl: string;
    description: string;
    durationSec?: number | null;
    sectionHeading?: string | null;
    narration: {
      text: string;
      audioUrl: string;
      start: number;
      seconds: number;
      heading?: string | null;
    }[];
  }[];
  saveStatus?: "IN_PROGRESS" | "COMPLETED" | "FAILED" | null;
  saveErrorCode?: string | null;
  accidentTypeName?: string | null;
  /** 완성된 영상 주소 */
  videoUrl?: string;
  durationSec?: number | null;
  /** 파일명 입력칸의 기본값. 분석에서 추천한 제목 또는 마지막 저장 제목을 쓴다. */
  suggestedFileName?: string | null;
}

export const videoResultQueryKey = (videoId: string) =>
  ["videos", videoId, "result"] as const;

/** 생성이 끝난 최종 영상 정보. 아직 완성 전이면 서버가 409 VIDEO_NOT_READY */
export function useVideoResult(videoId: string, enabled = true) {
  return useQuery({
    enabled,
    // 완성 전(409)은 다시 시도해도 같으니 바로 실패로 넘긴다
    retry: (count, error) =>
      getApiErrorCode(error) !== "VIDEO_NOT_READY" && count < 1,
    queryKey: videoResultQueryKey(videoId),
    structuralSharing: (previous, current) => {
      const old = previous as VideoResultResponse | undefined;
      const next = current as VideoResultResponse;
      if (
        !next.scenes?.length ||
        old?.previewGenerationId !== next.previewGenerationId
      )
        return next;
      return replaceEqualDeep(old, {
        ...next,
        scenes: next.scenes.map((scene, i) => ({
          ...scene,
          videoUrl: keepPresignedUrl(
            old?.scenes?.[i]?.videoUrl,
            scene.videoUrl,
          ),
          narration: scene.narration.map((cue, j) => ({
            ...cue,
            audioUrl: keepPresignedUrl(
              old?.scenes?.[i]?.narration[j]?.audioUrl,
              cue.audioUrl,
            ),
          })),
        })),
      });
    },
    refetchInterval: (query) =>
      query.state.data?.saveStatus === "IN_PROGRESS" ? 2000 : false,
    queryFn: async () => {
      const { data } = await apiClient.get<VideoResultResponse>(
        `/videos/${videoId}/result`,
      );
      return data;
    },
  });
}
