import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { apiClient } from "@/shared/api";
import { ROUTES } from "@/shared/config";

import type { DraftStep, SortOrder } from "../model/enums";

export interface DraftVideo {
  id: string;
  /** 보고서 제목 (분석 전이면 보고서 파일명) */
  title: string;
  /** ISO 날짜 문자열 */
  updatedAt: string;
  /** 어느 단계에서 멈췄는지 */
  step: DraftStep;
  /** 그 단계 작업(분석·스토리보드·영상 생성)이 실패했는지 → "오류 발생" */
  failed: boolean;
  /** 그 단계 작업이 아직 진행 중인지 (예: 분석 중에 뒤로가기로 나간 작업) */
  inProgress?: boolean;
}

export interface DraftsParams {
  keyword?: string;
  sort: SortOrder;
}

export const draftsQueryKey = ["drafts"] as const;

export function useDrafts(params: DraftsParams) {
  return useQuery({
    queryKey: [...draftsQueryKey, params],
    queryFn: async () => {
      const { data } = await apiClient.get<{ items: DraftVideo[] }>("/drafts", {
        params,
      });
      return data.items;
    },
    placeholderData: keepPreviousData,
  });
}

/** "이어서 작업하기"로 갈 화면 */
export function getDraftResumeRoute(draft: DraftVideo) {
  // 영상 생성 단계는 진행 화면으로 (생성 중이면 진행 상황, 끝났으면 완성 화면, 실패면 다시 시도)
  if (draft.step === "GENERATION") return ROUTES.videoGeneration(draft.id);
  if (draft.step === "STORYBOARD") return ROUTES.videoStoryboard(draft.id);
  // 분석이 실패했거나 아직 진행 중이면 분석 화면(다시 시도 / 진행 상황, 끝나면 결과로 자동 이동),
  // 끝났으면 분석 결과 화면
  return draft.failed || draft.inProgress
    ? ROUTES.videoAnalysis(draft.id)
    : ROUTES.videoAnalysisResult(draft.id);
}
