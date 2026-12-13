"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import {
  GENERATION_JOB_STEPS,
  PREVIEW_JOB_STEPS,
  generationQueryKey,
  useGenerationStatus,
  useVideoResult,
  VIDEO_CREATION_STEP,
  VIDEO_CREATION_STEPS,
  type GenerationStatusResponse,
} from "@/entities/video";
import { useStartGeneration } from "@/features/start-generation";
import { getApiErrorCode } from "@/shared/api";
import { ROUTES } from "@/shared/config";
import { useUnsavedChangesGuard } from "@/shared/lib";
import { ConfirmDialog, FilmIcon } from "@/shared/ui";
import { AppTopBar } from "@/widgets/app-top-bar";
import { JobErrorCard, JobProgressCard } from "@/widgets/job-status";

export function VideoGenerationPage({ videoId }: { videoId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, isError } = useGenerationStatus(videoId);
  const retry = useStartGeneration(videoId);

  const status = data?.status;
  const step = data?.step;
  const preview = !step || PREVIEW_JOB_STEPS.some((item) => item.key === step);
  const loadPreview = status === "COMPLETED" && step === "PREVIEW_READY";
  const result = useVideoResult(videoId, loadPreview);
  const completed =
    status === "COMPLETED" &&
    (!loadPreview || (result.isSuccess && !result.isFetching));
  // 생성은 Make에서 돌아서 화면을 나가도 계속된다.
  // 막지는 않고, 사이드바 이동·로그아웃 때 "계속 만들어진다"는 것만 알려준다
  const generating = status === "IN_PROGRESS";
  const leaveGuard = useUnsavedChangesGuard(false, {
    confirmLeave: generating,
  });

  // 생성이 끝나면 완료 표시를 잠깐 보여준 뒤 완성 화면으로 이동
  useEffect(() => {
    if (!completed) return;
    const timer = setTimeout(
      () => router.replace(ROUTES.videoComplete(videoId)),
      1200,
    );
    return () => clearTimeout(timer);
  }, [completed, router, videoId]);

  const handleRetry = () => {
    // 진행 화면으로 바로 바꾸고 폴링을 다시 시작한다.
    // 다시 시작했거나 이미 생성 중이면(409 GENERATION_IN_PROGRESS) 진행 화면으로 돌아간다
    const showProgress = () => {
      queryClient.setQueryData<GenerationStatusResponse>(
        generationQueryKey(videoId),
        { status: "IN_PROGRESS", step: "GENERATE_SCENES" },
      );
      void queryClient.invalidateQueries({
        queryKey: ["videos", videoId, "result"],
        refetchType: "none",
      });
      queryClient.invalidateQueries({
        queryKey: generationQueryKey(videoId),
      });
    };
    retry.mutate(undefined, {
      onSuccess: showProgress,
      onError: (error) => {
        if (getApiErrorCode(error) === "GENERATION_IN_PROGRESS") showProgress();
      },
    });
  };

  // 생성 실패 또는 상태 조회 자체가 실패한 경우
  const tooLong = data?.errorCode === "E-306";
  const failed = status === "FAILED" || isError;

  return (
    <>
      <AppTopBar
        items={VIDEO_CREATION_STEPS}
        currentIndex={VIDEO_CREATION_STEP.generate}
      />
      <main className="flex flex-1 flex-col items-center px-5 py-10 sm:px-8 lg:min-h-0 lg:overflow-y-auto lg:[scrollbar-gutter:stable] [&>*]:my-auto">
        {loadPreview && result.isError ? (
          <JobErrorCard
            title="본편 미리보기를 불러오지 못했습니다."
            description="준비된 영상과 음성 정보를 다시 불러올 수 있어요."
            retryLabel="미리보기 다시 불러오기"
            retrying={result.isFetching}
            onBack={() => router.push(ROUTES.videoStoryboard(videoId))}
            onRetry={() => void result.refetch()}
          />
        ) : failed && !retry.isPending ? (
          <JobErrorCard
            title={
              tooLong
                ? "인트로를 포함해 30초를 넘었어요."
                : "영상을 생성하지 못했습니다."
            }
            description={
              tooLong
                ? "스토리보드에서 본편 내레이션을 줄여 주세요."
                : undefined
            }
            retryLabel={tooLong ? "내레이션 수정" : undefined}
            errorCode={data?.errorCode ?? undefined}
            retrying={retry.isPending}
            onBack={() => router.push(ROUTES.videoStoryboard(videoId))}
            onRetry={
              tooLong
                ? () => router.push(ROUTES.videoStoryboard(videoId))
                : handleRetry
            }
          />
        ) : (
          <JobProgressCard
            icon={<FilmIcon />}
            title={
              preview
                ? "본편 미리보기를 준비하고 있습니다"
                : "영상을 생성하고 있습니다"
            }
            completedTitle={
              preview
                ? "본편 미리보기가 준비됐어요"
                : "영상 생성이 완료되었습니다"
            }
            completedDescription={
              preview
                ? "영상 미리보기로 이동합니다."
                : "완성된 영상 화면으로 이동합니다."
            }
            footnote="생성이 완료되면 자동으로 다음 화면으로 이동합니다. 이 화면을 벗어나도 생성은 계속되고, 임시저장에서 다시 확인할 수 있어요."
            steps={preview ? PREVIEW_JOB_STEPS : GENERATION_JOB_STEPS}
            currentStep={step}
            estimatedMinutes={data?.estimatedMinutes}
            progress={
              loadPreview && !completed ? "indeterminate" : data?.progress
            }
            completed={completed}
          />
        )}
      </main>

      <ConfirmDialog
        open={leaveGuard.reason === "leave"}
        title="영상은 계속 만들어지고 있어요"
        description={
          "화면을 나가도 영상 생성은 멈추지 않아요.\n완성되면 임시저장에서 이어서 확인할 수 있어요."
        }
        cancelLabel="계속 보기"
        confirmLabel="나가기"
        onCancel={leaveGuard.cancel}
        onConfirm={leaveGuard.confirm}
      />
    </>
  );
}
