import { useMutation, useQueryClient } from "@tanstack/react-query";

import { storyboardQueryKey, type StoryboardResponse } from "@/entities/video";
import { apiClient } from "@/shared/api";

/**
 * 장면 하나를 고친다. 쓰는 것만 보낸다 (안 쓰는 필드를 빈 글자로 보내면 서버가 AI를 부를 수 있음)
 * - imageInstruction: 이미지를 요청대로 다시 그린다 (AI, 비동기)
 * - motionInstruction: 이미지는 그대로, 영상 동작 프롬프트만 다시 쓴다 (AI, 비동기)
 * - narration: 나레이션만 바꾼다 (AI 없음, 바로 반영)
 * - regenerate: 실패한 장면을 원래 내용으로 다시 그린다 (AI, 비동기)
 */
export type SceneRevision = { sceneIndex: number } & (
  | { imageInstruction: string }
  | { motionInstruction: string }
  | { narration: string }
  | { regenerate: true }
);

interface RevisionResponse {
  /** AI 작업 번호. 나레이션만 고치면 null (바로 끝남) */
  generationId: number | null;
  description: string | null;
  durationSec: number | null;
}

/** 장면 하나를 고친다 (다른 장면은 그대로) */
export function useReviseStoryboard(videoId: string) {
  const queryClient = useQueryClient();
  const key = storyboardQueryKey(videoId);

  return useMutation({
    mutationFn: async (revision: SceneRevision) => {
      const { data } = await apiClient.post<RevisionResponse>(
        `/videos/${videoId}/storyboard/revisions`,
        revision,
      );
      return data;
    },
    onSuccess: (data, revision) => {
      const aiRunning = data?.generationId != null;
      // 화면에 바로 반영: AI 작업이면 그 장면을 "만드는 중"으로, 나레이션·동작은 새 내용으로
      queryClient.setQueryData<StoryboardResponse>(key, (prev) =>
        prev
          ? {
              ...prev,
              status: aiRunning ? "IN_PROGRESS" : prev.status,
              scenes: prev.scenes.map((scene) => {
                if (scene.index !== revision.sceneIndex) return scene;
                return {
                  ...scene,
                  ...(aiRunning && { status: "IN_PROGRESS", errorCode: null }),
                  ...("narration" in revision && {
                    description: data?.description ?? revision.narration,
                    durationSec: data?.durationSec ?? scene.durationSec,
                  }),
                  ...("motionInstruction" in revision && {
                    motionInstruction: revision.motionInstruction,
                  }),
                };
              }),
            }
          : prev,
      );
      queryClient.invalidateQueries({ queryKey: key });
    },
  });
}
