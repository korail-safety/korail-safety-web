"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/shared/lib";

export interface VideoPlayerProps {
  src?: string;
  durationSec?: number;
  className?: string;
}

/** 로드 실패 시 다시 불러오는 횟수와 간격 (생성 직후엔 S3 업로드가 조금 늦게 끝날 수 있다) */
const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 3000;

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** 영상 재생 영역. 주소가 없으면 길이만 보여주는 자리 표시 */
export function VideoPlayer({ src, durationSec, className }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [retries, setRetries] = useState(0);
  const [failed, setFailed] = useState(false);
  // 주소가 바뀌면(다른 영상, 새 서명 주소) 실패 기록을 처음부터 다시 센다
  const [prevSrc, setPrevSrc] = useState(src);
  if (src !== prevSrc) {
    setPrevSrc(src);
    setRetries(0);
    setFailed(false);
  }

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const retrying = retries > 0 && !failed;

  // 불러오기 실패: 잠시 뒤 같은 주소로 다시 불러오고, 여러 번 실패하면 안내를 보여준다
  const handleError = () => {
    if (retries >= MAX_RETRIES) {
      setFailed(true);
      return;
    }
    setRetries((count) => count + 1);
    timerRef.current = setTimeout(
      () => videoRef.current?.load(),
      RETRY_DELAY_MS,
    );
  };

  const handleManualRetry = () => {
    setRetries(0);
    setFailed(false);
    videoRef.current?.load();
  };

  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden rounded-card bg-player",
        className,
      )}
    >
      {src ? (
        <>
          {/* absolute: 영상 원래 크기가 상자 크기를 키우지 않게 한다.
              상자 크기는 사용하는 쪽(aspect-video, flex-1 등)이 정하고, 영상은 그 안에 비율대로 맞춘다 */}
          <video
            ref={videoRef}
            src={src}
            controls
            onError={handleError}
            // 다시 불러오기에 성공하면 안내를 지운다
            onLoadedData={() => setRetries(0)}
            className="absolute inset-0 size-full object-contain"
          />
          {(retrying || failed) && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-player text-sm text-white">
              {failed ? (
                <>
                  <p>영상을 불러오지 못했어요.</p>
                  <button
                    type="button"
                    onClick={handleManualRetry}
                    className="rounded-control border border-white/40 px-4 py-2 hover:bg-white/10"
                  >
                    다시 불러오기
                  </button>
                </>
              ) : (
                <>
                  <span className="size-8 animate-spin rounded-full border-[3px] border-white/30 border-t-white" />
                  <p>영상을 불러오는 중이에요...</p>
                </>
              )}
            </div>
          )}
        </>
      ) : (
        <p className="flex items-center gap-2 text-sm text-white">
          <span aria-hidden="true">▶</span>
          {durationSec !== undefined && formatDuration(durationSec)} 영상
        </p>
      )}
    </div>
  );
}
