import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  generationQueryKey,
  videoResultQueryKey,
  type GenerationStatusResponse,
} from "@/entities/video";
import { apiClient, getApiErrorCode } from "@/shared/api";

/** 검토를 마친 분석 결과로 영상 생성을 시작한다 */
export function useStartGeneration(videoId: string) {
  const queryClient = useQueryClient();

  // 다시 생성할 때 이전 생성의 "완료" 상태와 완성 영상이 캐시에 남아 있으면,
  // 진행 화면이 그걸 보고 곧바로 예전 완성 화면으로 넘어가 버린다.
  // 그래서 상태를 "진행 중"으로 바꿔 두고, 예전 완성 영상 정보는 지운다.
  const markInProgress = () => {
    queryClient.setQueryData<GenerationStatusResponse>(
      generationQueryKey(videoId),
      { status: "IN_PROGRESS", step: "GENERATE_SCENES" },
    );
    queryClient.invalidateQueries({ queryKey: generationQueryKey(videoId) });
    queryClient.removeQueries({ queryKey: videoResultQueryKey(videoId) });
  };

  return useMutation({
    mutationFn: async () => {
      await apiClient.post(`/videos/${videoId}/generation`);
    },
    onSuccess: markInProgress,
    onError: (error) => {
      // 이미 생성 중이면 진행 화면으로 가므로 똑같이 맞춰 둔다
      if (getApiErrorCode(error) === "GENERATION_IN_PROGRESS") markInProgress();
    },
  });
}
