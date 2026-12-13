import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { accidentTypesQueryKey } from "@/entities/accident-type";
import {
  draftsQueryKey,
  libraryVideosQueryKey,
  type VideoResultResponse,
} from "@/entities/video";
import { apiClient } from "@/shared/api";

export interface SaveVideoRequest {
  fileName: string;
  previewGenerationId?: number;
  browserIntro?: boolean;
  /** 기존 유형 이름 또는 새로 만들 유형 이름 (서버가 없으면 새로 만든다) */
  accidentTypeName: string;
}

export function useSaveVideo(videoId: string) {
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  // 완성 영상 업로드 진행률(0~100). 저장 화면 진행 막대에 쓴다
  const [uploadPercent, setUploadPercent] = useState(0);

  const mutation = useMutation({
    onMutate: () => {
      setUploading(false);
      setUploadPercent(0);
    },
    mutationFn: async ({ browserIntro, ...body }: SaveVideoRequest) => {
      if (browserIntro && body.previewGenerationId) {
        const { titledMovie } = await import("../lib/titleMovie");
        const movie = await titledMovie(
          videoId,
          body.previewGenerationId,
          body.fileName,
        );
        const form = new FormData();
        form.append("movie", movie, "final.mp4");
        form.append("fileName", body.fileName);
        form.append("accidentTypeName", body.accidentTypeName);
        form.append("previewGenerationId", String(body.previewGenerationId));
        setUploading(true);
        const saved = await apiClient.post<{ status: "COMPLETED" }>(
          `/videos/${videoId}/save-with-intro`,
          form,
          {
            headers: { "Content-Type": "multipart/form-data" },
            timeout: 120_000,
            onUploadProgress: (event) => {
              if (event.total) {
                setUploadPercent(
                  Math.round((event.loaded / event.total) * 100),
                );
              }
            },
          },
        );
        return saved.data.status;
      }
      const { data } = await apiClient.post<{
        status: "IN_PROGRESS" | "COMPLETED";
      }>(`/videos/${videoId}/save`, body);
      return data.status;
    },
    onSuccess: (saveStatus) => {
      queryClient.setQueryData<VideoResultResponse>(
        ["videos", videoId, "result"],
        (previous) => previous && { ...previous, saveStatus },
      );
      void queryClient.invalidateQueries({
        queryKey: ["videos", videoId, "result"],
      });
      void queryClient.invalidateQueries({ queryKey: accidentTypesQueryKey });
      void queryClient.invalidateQueries({ queryKey: libraryVideosQueryKey });
      void queryClient.invalidateQueries({ queryKey: draftsQueryKey });
    },
  });
  return { ...mutation, uploading, uploadPercent };
}
