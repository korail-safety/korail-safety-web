import { useMutation, useQueryClient } from "@tanstack/react-query";

import { accidentTypesQueryKey } from "@/entities/accident-type";
import { draftsQueryKey, libraryVideosQueryKey } from "@/entities/video";
import { apiClient } from "@/shared/api";

export interface SaveVideoRequest {
  fileName: string;
  /** 기존 유형 이름 또는 새로 만들 유형 이름 (서버가 없으면 새로 만든다) */
  accidentTypeName: string;
}

export function useSaveVideo(videoId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: SaveVideoRequest) => {
      const { data } = await apiClient.post<{ status: string }>(`/videos/${videoId}/save`, body);
      if (data.status !== "COMPLETED") throw new Error("SAVE_INCOMPLETE");
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: accidentTypesQueryKey });
      void queryClient.invalidateQueries({ queryKey: libraryVideosQueryKey });
      void queryClient.invalidateQueries({ queryKey: draftsQueryKey });
    },
  });
}
