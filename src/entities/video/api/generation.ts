import { useQuery } from "@tanstack/react-query";

import { apiClient, getApiErrorCode } from "@/shared/api";

import type { GenerationStatus, GenerationStep } from "../model/enums";
import type { PreviewStep } from "../model/jobSteps";

/**
 * 영상 생성 상태. 실제 생성은 서버가 아니라 Make(자동화 도구)에서 돌고,
 * step·progress는 Make가 보고해 줄 때만 채워진다 (없으면 null 또는 빠짐)
 */
export interface GenerationStatusResponse {
  introTitle?: string | null;
  status: GenerationStatus;
  step?: GenerationStep | PreviewStep | null;
  estimatedMinutes?: number | null;
  /** 진행률 0~100. 서버가 셀 수 있을 때만 */
  progress?: number | null;
  errorCode?: string | null;
}

export const generationQueryKey = (videoId: string) =>
  ["videos", videoId, "generation"] as const;

const POLLING_INTERVAL_MS = 3000;

/** 영상 생성이 진행 중인 동안 3초마다 상태를 다시 조회한다. */
export function useGenerationStatus(videoId: string) {
  return useQuery({
    queryKey: generationQueryKey(videoId),
    queryFn: async () => {
      const { data } = await apiClient.get<GenerationStatusResponse>(
        `/videos/${videoId}/generation`,
      );
      return data;
    },
    refetchInterval: (query) =>
      query.state.data?.status === "IN_PROGRESS" ? POLLING_INTERVAL_MS : false,
    // 아직 생성을 시작하지 않은 작업(404 JOB_NOT_FOUND)은 다시 시도해도 같으니 바로 넘긴다
    retry: (count, error) =>
      getApiErrorCode(error) !== "JOB_NOT_FOUND" && count < 1,
  });
}
