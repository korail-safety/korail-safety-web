import { cn } from "@/shared/lib";

export interface VideoPlayerProps {
  src?: string;
  durationSec?: number;
  className?: string;
}

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** 영상 재생 영역. 주소가 없으면 길이만 보여주는 자리 표시 */
export function VideoPlayer({ src, durationSec, className }: VideoPlayerProps) {
  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden rounded-card bg-player",
        className,
      )}
    >
      {src ? (
        // absolute: 영상 원래 크기가 상자 크기를 키우지 않게 한다.
        // 상자 크기는 사용하는 쪽(aspect-video, flex-1 등)이 정하고, 영상은 그 안에 비율대로 맞춘다
        <video
          src={src}
          controls
          className="absolute inset-0 size-full object-contain"
        />
      ) : (
        <p className="flex items-center gap-2 text-sm text-white">
          <span aria-hidden="true">▶</span>
          {durationSec !== undefined && formatDuration(durationSec)} 영상
        </p>
      )}
    </div>
  );
}
