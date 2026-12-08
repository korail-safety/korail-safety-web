import { useMutation, useQueryClient } from "@tanstack/react-query";

import { accidentTypesQueryKey } from "@/entities/accident-type";
import type { GenerationStatusResponse } from "@/entities/video";
import { apiClient } from "@/shared/api";

export interface SaveVideoRequest {
  fileName: string;
  /** 기존 유형 이름 또는 새로 만들 유형 이름 (서버가 없으면 새로 만든다) */
  accidentTypeName: string;
}

const POLLING_INTERVAL_MS = 3000;
/** 인트로 합치기가 이 시간 안에 안 끝나면 실패로 본다 (Make가 콜백을 못 보낸 경우 등) */
const POLLING_TIMEOUT_MS = 10 * 60 * 1000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * 완성된 영상을 라이브러리에 저장한다.
 * 저장하면 서버가 영상 앞에 3초 인트로(제목)를 붙이는 작업을 시작하고 바로 응답한다.
 * 그래서 저장 상태를 3초마다 확인해서, 인트로까지 붙어 라이브러리에 들어가면(COMPLETED) 성공으로 끝낸다.
 */
export function useSaveVideo(videoId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: SaveVideoRequest) => {
      await apiClient.post(`/videos/${videoId}/save`, body);

      const startedAt = Date.now();
      while (Date.now() - startedAt < POLLING_TIMEOUT_MS) {
        await sleep(POLLING_INTERVAL_MS);
        const { data } = await apiClient.get<GenerationStatusResponse>(
          `/videos/${videoId}/save`,
        );
        if (data.status === "COMPLETED") return;
        if (data.status === "FAILED") {
          throw new Error(data.errorCode ?? "SAVE_FAILED");
        }
      }
      throw new Error("SAVE_TIMEOUT");
    },
    // 새 사고 유형이 생겼을 수 있으므로 목록을 다시 불러온다
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: accidentTypesQueryKey }),
  });
}
