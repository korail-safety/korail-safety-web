"use client";

import { useState, type ReactNode } from "react";

import { cn, stripUrlQuery } from "@/shared/lib";

import { formatShortDate, type LibraryVideo } from "../api/library";

interface LibraryVideoCardProps {
  video: LibraryVideo;
  onOpen: () => void;
  /** 오른쪽 위 "⋯" 메뉴 자리 */
  menu?: ReactNode;
}

/** Figma VideoBox. 라이브러리 영상 카드 */
export function LibraryVideoCard({
  video,
  onOpen,
  menu,
}: LibraryVideoCardProps) {
  return (
    <article className="group flex flex-col rounded-card bg-white p-5">
      {/* 메뉴는 버튼 안에 넣을 수 없어서 겹쳐 띄운다. 기준 = 썸네일 오른쪽 위 */}
      <div className="relative">
        {menu && <div className="absolute top-1.5 right-1.5 z-10">{menu}</div>}

        <button
          type="button"
          onClick={onOpen}
          className="flex w-full cursor-pointer flex-col text-left"
          aria-label={`${video.title} 시청하기`}
        >
          <div className="flex aspect-video w-full items-center justify-center overflow-hidden rounded-control bg-canvas">
            {video.thumbnailUrl ? (
              // 서명(? 뒤)만 바뀐 같은 파일이면 다시 그리지 않게 경로로 key를 잡는다
              <Thumbnail
                key={stripUrlQuery(video.thumbnailUrl)}
                src={video.thumbnailUrl}
              />
            ) : (
              <span className="text-sm text-ink-tertiary">영상 썸네일</span>
            )}
          </div>

          <div className="mt-3 flex items-start justify-between gap-3">
            <p className="min-w-0 truncate text-[15px] font-bold text-ink">
              {video.title}
            </p>
            <span
              className={
                video.accidentType
                  ? "shrink-0 rounded-full bg-primary px-3.5 py-1 text-2xs font-semibold text-white"
                  : "shrink-0 rounded-full bg-canvas px-3.5 py-1 font-semibold text-2xs text-ink-secondary"
              }
            >
              {video.accidentType?.name ?? "미분류"}
            </span>
          </div>
          <p className="mt-2 text-2xs text-ink-secondary">
            수정일 {formatShortDate(video.updatedAt)}
          </p>
        </button>
      </div>
    </article>
  );
}

/**
 * 썸네일 이미지. 카드는 가로(16:9)인데 영상은 세로(9:16)라,
 * 가운데에 썸네일 전체를 보여주고 양옆은 같은 이미지를 흐리게 깔아 채운다 (쇼츠 썸네일 방식).
 * 받는 동안은 반짝이는 자리 표시를 보여주고, 다 받으면 부드럽게 나타난다
 */
function Thumbnail({ src }: { src: string }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <span className="relative block size-full overflow-hidden">
      {!loaded && (
        <span aria-hidden="true" className="absolute inset-0 overflow-hidden">
          <span className="absolute inset-y-0 left-0 w-2/5 animate-shimmer bg-linear-to-r from-transparent via-white/60 to-transparent" />
        </span>
      )}
      {/* S3 임시 주소라 next/image 대신 img. 화면 아래 카드는 보일 때 받는다 */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className={cn(
          "absolute inset-0 size-full scale-110 object-cover blur-lg transition-opacity duration-300",
          loaded ? "opacity-60" : "opacity-0",
        )}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        // 캐시에 있어 이벤트 연결 전에 이미 다 받은 경우도 처리
        ref={(image) => {
          if (image?.complete && image.naturalWidth > 0) setLoaded(true);
        }}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={cn(
          "relative mx-auto h-full w-auto object-contain transition-[opacity,scale] duration-300 group-hover:scale-[1.02]",
          loaded ? "opacity-100" : "opacity-0",
        )}
      />
    </span>
  );
}
