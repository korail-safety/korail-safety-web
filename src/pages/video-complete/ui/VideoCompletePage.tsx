"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import {
  draftsQueryKey,
  libraryVideosQueryKey,
  useVideoResult,
  VIDEO_CREATION_STEP,
  VIDEO_CREATION_STEPS,
} from "@/entities/video";
import { ScenePreview } from "./ScenePreview";
import { SaveProgressScreen } from "./SaveProgressScreen";
import { SaveVideoForm, useSaveVideo } from "@/features/save-video";
import { getApiErrorCode } from "@/shared/api";
import { ROUTES } from "@/shared/config";
import { useUnsavedChangesGuard } from "@/shared/lib";
import { Button, ConfirmDialog, Toast, VideoPlayer } from "@/shared/ui";
import { AppTopBar } from "@/widgets/app-top-bar";
import { LeaveWorkDialog } from "@/widgets/leave-work-dialog";

const FORM_ID = "save-video-form";

export function VideoCompletePage({ videoId }: { videoId: string }) {
  const router = useRouter();
  const { data, error, isError, refetch } = useVideoResult(videoId);
  // 아직 완성 전(409 VIDEO_NOT_READY)이면 생성 진행 화면으로 돌려보낸다
  const notReady = getApiErrorCode(error) === "VIDEO_NOT_READY";

  useEffect(() => {
    if (notReady) router.replace(ROUTES.videoGeneration(videoId));
  }, [notReady, router, videoId]);

  const save = useSaveVideo(videoId);
  const accepted = data?.saveStatus === "IN_PROGRESS";
  const saving = save.isPending || accepted;
  const saved = data?.saveStatus === "COMPLETED";
  const preview = !!data?.browserIntro || !!data?.scenes?.length;
  const queryClient = useQueryClient();
  useEffect(() => {
    if (saved) {
      void queryClient.invalidateQueries({ queryKey: libraryVideosQueryKey });
      void queryClient.invalidateQueries({ queryKey: draftsQueryKey });
    }
  }, [saved, queryClient]);
  const [errorToastId, setErrorToastId] = useState<number | null>(null);
  // 라이브러리에 저장하기 전에 나가면 임시저장할지 묻는다 (저장 전 영상은 아직 임시저장 목록에 있다)
  const leaveGuard = useUnsavedChangesGuard(
    Boolean(data?.browserIntro && saving),
    {
      confirmLeave: !!data && !saving && !saved,
    },
  );

  const topBar = (
    <AppTopBar
      items={VIDEO_CREATION_STEPS}
      currentIndex={VIDEO_CREATION_STEP.generate}
    />
  );
  if (saving && !saved) {
    return (
      <>
        {topBar}
        <SaveProgressScreen
          localIntro={!!data?.browserIntro}
          uploading={save.uploading}
          uploadPercent={save.uploadPercent}
          accepted={accepted}
          preview={preview}
          reconnecting={isError}
        />
        <ConfirmDialog
          open={leaveGuard.reason === "dirty"}
          title="영상을 저장하고 있어요. 화면을 나갈까요?"
          description="지금 나가면 저장이 중단될 수 있어요."
          cancelLabel="계속 저장"
          confirmLabel="나가기"
          onCancel={leaveGuard.cancel}
          onConfirm={leaveGuard.confirm}
        />
      </>
    );
  }
  if (!data && (!isError || notReady)) {
    return (
      <>
        {topBar}
        <main className="flex flex-1 items-center justify-center text-ink-secondary">
          <p role="status">영상 상태를 확인하고 있어요.</p>
        </main>
      </>
    );
  }

  return (
    <>
      {topBar}
      <div className="flex flex-1 flex-col lg:min-h-0 lg:overflow-y-auto lg:[scrollbar-gutter:stable]">
        <main className="mx-auto flex w-full max-w-[1280px] 2xl:max-w-[1600px] flex-1 flex-col px-5 pt-6 pb-8 sm:px-8 lg:px-[35px] lg:pt-[33px]">
          <h1 className="text-2xl font-bold text-ink sm:text-[28px]">
            {preview ? "영상 미리보기" : "영상 확인"}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            {preview
              ? "본편을 시청한 뒤 제목을 입력해 주세요. 저장하면 입력한 제목이 본편 앞에 3초 동안 표시됩니다."
              : data?.requiresIntroGeneration
                ? "기존 장면을 확인하고 인트로를 완성해 주세요."
                : "완성본을 확인한 뒤 파일명과 사고 유형을 정해 저장해 주세요."}
          </p>

          {isError && !notReady ? (
            <div className="mt-6 flex flex-col items-center gap-4 rounded-card bg-white px-5 py-16 text-center">
              <p className="text-[15px] text-ink">
                영상을 불러오지 못했습니다.
              </p>
              <Button variant="secondary" onClick={() => refetch()}>
                다시 불러오기
              </Button>
            </div>
          ) : (
            <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
              {data?.scenes?.some((scene) => scene.videoUrl) &&
              !data.videoUrl ? (
                <ScenePreview
                  key={data.previewGenerationId}
                  scenes={data.scenes}
                />
              ) : (
                <VideoPlayer
                  src={data?.videoUrl}
                  durationSec={data?.durationSec ?? undefined}
                  className="mx-auto aspect-[9/16] w-full max-w-[320px]"
                />
              )}

              <section className="flex flex-col rounded-card bg-white p-5 sm:p-[30px]">
                <h2 className="text-lg font-bold text-ink">
                  {preview ? "제목 입력 및 저장" : "라이브러리에 저장"}
                </h2>
                <div className="mt-5">
                  {data?.requiresIntroGeneration && (
                    <p>
                      이전 방식으로 만든 본편입니다. 스토리보드에서 장면을
                      준비한 뒤 이 화면에서 제목을 입력해 주세요.
                    </p>
                  )}
                  {data?.saveStatus === "FAILED" && (
                    <p role="alert" className="mb-3 text-danger">
                      {data.saveErrorCode === "E-306"
                        ? "30초를 넘었습니다. 스토리보드에서 내레이션을 줄여 주세요."
                        : "최종 영상 제작에 실패했습니다. 준비된 장면으로 다시 저장할 수 있어요."}
                    </p>
                  )}
                  {data && !data.requiresIntroGeneration && !saved && (
                    <SaveVideoForm
                      formId={FORM_ID}
                      defaultFileName={
                        save.variables?.fileName ?? data.suggestedFileName ?? ""
                      }
                      previewGenerationId={
                        data.previewGenerationId ?? undefined
                      }
                      defaultAccidentType={
                        save.variables?.accidentTypeName ??
                        data.accidentTypeName ??
                        ""
                      }
                      onSave={(values) => {
                        save.mutate(
                          {
                            ...values,
                            browserIntro: data.browserIntro,
                            previewGenerationId:
                              data.previewGenerationId ?? undefined,
                          },
                          {
                            onError: () => {
                              setErrorToastId(Date.now());
                              void refetch();
                            },
                          },
                        );
                      }}
                    />
                  )}
                </div>
              </section>
            </div>
          )}

          <div className="mt-6 flex shrink-0 flex-col gap-2.5 sm:flex-row sm:justify-end">
            {/* 마음에 안 드는 장면이 있으면 스토리보드에서 고치고 다시 생성한다.
                다시 생성하면 고친 장면만 새로 만들고 나머지 장면 영상은 재사용된다 */}
            <Button
              variant="secondary"
              onClick={() => router.push(ROUTES.videoStoryboard(videoId))}
            >
              이전 : 스토리보드 수정
            </Button>
            {data?.requiresIntroGeneration ? (
              <Button
                onClick={() => router.push(ROUTES.videoStoryboard(videoId))}
              >
                장면 준비하기
              </Button>
            ) : (
              <Button type="submit" form={FORM_ID} disabled={!data || saved}>
                {preview ? "제목 확정하고 저장" : "라이브러리에 저장"}
              </Button>
            )}
          </div>
        </main>
      </div>

      <LeaveWorkDialog
        open={leaveGuard.reason === "leave"}
        videoId={videoId}
        onLeave={leaveGuard.confirm}
        onCancel={leaveGuard.cancel}
      />

      {/* 8-1 · 저장 완료 */}
      <ConfirmDialog
        open={saved}
        dismissible={false}
        title="라이브러리에 저장했어요."
        cancelLabel="첫 화면으로 이동"
        confirmLabel="라이브러리 가기"
        onCancel={() => router.push(ROUTES.videoCreate)}
        onConfirm={() => router.push(ROUTES.library)}
      />

      {errorToastId && (
        <div className="fixed right-5 bottom-5 left-5 z-50 flex justify-end lg:left-auto lg:w-[720px]">
          <Toast
            key={errorToastId}
            variant="error"
            message="저장하지 못했습니다. 현재 장면과 저장 상태를 확인한 뒤 다시 시도해 주세요."
            duration={4000}
            onClose={() => setErrorToastId(null)}
          />
        </div>
      )}
    </>
  );
}
