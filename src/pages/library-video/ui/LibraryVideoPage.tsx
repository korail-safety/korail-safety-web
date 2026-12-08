"use client";

import { isAxiosError } from "axios";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { formatShortDate, useLibraryVideo } from "@/entities/video";
import { DeleteVideoDialog } from "@/features/delete-video";
import { ROUTES } from "@/shared/config";
import { Button, buttonClassName, VideoPlayer } from "@/shared/ui";
import { AppTopBar } from "@/widgets/app-top-bar";

/** 9-3 · 영상 시청 */
export function LibraryVideoPage({ videoId }: { videoId: string }) {
  const router = useRouter();
  const { data, isError, error, refetch } = useLibraryVideo(videoId);
  const [deleting, setDeleting] = useState(false);

  const notFound = isAxiosError(error) && error.response?.status === 404;

  return (
    <>
      <AppTopBar items={["라이브러리", "영상 시청"]} currentIndex={1} />
      <div className="flex flex-1 flex-col lg:min-h-0 lg:overflow-y-auto lg:[scrollbar-gutter:stable]">
        <main className="mx-auto flex w-full max-w-[1280px] 2xl:max-w-[1600px] flex-1 flex-col px-5 pt-6 pb-8 sm:px-8 lg:px-[35px] lg:pt-[33px]">
          {isError ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-card bg-white px-5 py-16 text-center">
              <p className="text-[15px] text-ink">
                {notFound
                  ? "삭제되었거나 없는 영상입니다."
                  : "영상을 불러오지 못했습니다."}
              </p>
              <div className="flex gap-2.5">
                {!notFound && (
                  <Button variant="secondary" onClick={() => refetch()}>
                    다시 불러오기
                  </Button>
                )}
                <Button onClick={() => router.push(ROUTES.library)}>
                  라이브러리로 가기
                </Button>
              </div>
            </div>
          ) : (
            <>
              {data ? (
                <>
                  <h1 className="truncate text-2xl font-bold text-ink sm:text-[28px]">
                    {data.title}
                  </h1>
                  <p className="mt-1 text-sm text-ink-secondary">
                    최종 수정일 {formatShortDate(data.updatedAt)}
                    <span className="mx-2 text-canvas" aria-hidden="true">
                      |
                    </span>
                    {data.accidentType?.name ?? "미분류"}
                    {data.reportFileName && (
                      <>
                        <span className="mx-2 text-canvas" aria-hidden="true">
                          |
                        </span>
                        보고서 {data.reportFileName}
                      </>
                    )}
                  </p>
                </>
              ) : (
                <div aria-hidden="true">
                  <div className="h-9 w-80 max-w-full animate-pulse rounded-control bg-white" />
                  <div className="mt-2 h-5 w-48 animate-pulse rounded-control bg-white" />
                </div>
              )}

              {/* 영상은 세로(9:16, 쇼츠). 가운데에 두고, 화면 높이 안에 들어오게 폭을 줄인다 (최대 360px) */}
              <VideoPlayer
                src={data?.videoUrl}
                durationSec={data?.durationSec}
                className={
                  data
                    ? "mx-auto mt-6 aspect-[9/16] w-full max-w-[min(360px,calc((100dvh-300px)*9/16))]"
                    : "mx-auto mt-6 aspect-[9/16] w-full max-w-[min(360px,calc((100dvh-300px)*9/16))] animate-pulse"
                }
              />

              <div className="mt-6 mb-4 flex shrink-0 flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                <Button
                  variant="secondary"
                  disabled={!data}
                  onClick={() => setDeleting(true)}
                >
                  삭제하기
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => router.push(ROUTES.library)}
                >
                  라이브러리로 가기
                </Button>
                {data?.downloadUrl ? (
                  // 서버가 "제목.mp4"로 받도록 만든 주소라 누르면 바로 내려받는다
                  <a href={data.downloadUrl} className={buttonClassName()}>
                    다운로드
                  </a>
                ) : (
                  <Button disabled>다운로드</Button>
                )}
              </div>
            </>
          )}
        </main>
      </div>

      <DeleteVideoDialog
        videoId={deleting ? videoId : null}
        onClose={() => setDeleting(false)}
        onDeleted={() => router.replace(ROUTES.library)}
      />
    </>
  );
}
