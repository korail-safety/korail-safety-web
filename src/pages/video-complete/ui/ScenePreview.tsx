"use client";

import { useEffect, useRef, useState } from "react";
import {
  createPreviewPlayback,
  initialPlayback,
  type PreviewScene,
} from "./previewPlayback";

function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

export function ScenePreview({ scenes }: { scenes: PreviewScene[] }) {
  const container = useRef<HTMLElement>(null);
  const controls = useRef<ReturnType<typeof createPreviewPlayback> | null>(
    null,
  );
  const [state, setState] = useState(initialPlayback);
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    const root = container.current!;
    const videos = Array.from(root.querySelectorAll("video"));
    const voices = scenes.map((_, i) =>
      Array.from(
        root.querySelectorAll<HTMLAudioElement>(`audio[data-scene="${i}"]`),
      ),
    );
    const playback = createPreviewPlayback(scenes, videos, voices, setState);
    controls.current = playback;
    return () => {
      playback.dispose();
      controls.current = null;
    };
  }, [scenes]);

  const toggle = () => controls.current?.toggle();
  const playLabel = state.failed
    ? "다시 재생"
    : state.playing
      ? "일시정지"
      : "재생";
  return (
    <section
      ref={container}
      aria-label="본편 미리보기"
      className="relative mx-auto aspect-[9/16] w-full max-w-[320px] self-start overflow-hidden rounded-card bg-black text-white fullscreen:max-w-none fullscreen:rounded-none"
    >
      {scenes.map((scene, i) => (
        <div
          key={scene.index}
          className={
            i === state.scene
              ? "absolute inset-0"
              : "invisible absolute inset-0"
          }
        >
          <video
            playsInline
            preload="auto"
            muted={muted || !!scene.narration.length}
            src={scene.videoUrl || undefined}
            aria-hidden="true"
            className="size-full object-contain"
          />
          {scene.narration.map((cue, j) => (
            <audio
              key={j}
              data-scene={i}
              preload="auto"
              muted={muted}
              src={cue.audioUrl}
            />
          ))}
        </div>
      ))}
      <div className="pointer-events-none absolute inset-0 mx-auto aspect-[9/16] h-full max-w-full text-center">
        {state.heading && (
          <span className="absolute left-[6%] top-[6%] rounded bg-[#0b203a] px-2 py-1 text-sm font-bold">
            {state.heading}
          </span>
        )}
        {state.caption && (
          <p className="absolute bottom-[13%] left-[6%] right-[6%] rounded bg-[#09111d]/95 px-2 py-1 text-sm font-semibold break-keep">
            {state.caption}
          </p>
        )}
      </div>
      <button
        type="button"
        aria-label={`본편 ${playLabel}`}
        onClick={toggle}
        className="absolute inset-0 flex w-full items-center justify-center focus-visible:outline-2 focus-visible:outline-inset"
      >
        {!state.playing && !state.failed && (
          <span
            aria-hidden="true"
            className="rounded-full bg-black/60 px-5 py-3 text-2xl"
          >
            ▶
          </span>
        )}
      </button>
      {state.failed && (
        <p
          role="alert"
          className="pointer-events-none absolute inset-x-3 top-1/2 rounded bg-black/80 p-2 text-center text-sm"
        >
          미리보기를 불러오지 못했습니다. 다시 재생해 주세요.
        </p>
      )}
      {state.playing && state.waiting && (
        <span
          role="status"
          aria-label="불러오는 중"
          className="pointer-events-none absolute left-1/2 top-1/2 size-8 -translate-x-1/2 -translate-y-1/2 animate-spin rounded-full border-2 border-white/40 border-t-white"
        />
      )}
      <div
        role="group"
        aria-label="재생 컨트롤"
        className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-linear-to-t from-black to-black/65 px-3 py-2 text-xs tabular-nums"
      >
        <button
          type="button"
          aria-label={playLabel}
          onClick={toggle}
          className="min-h-8 min-w-6 text-base"
        >
          {state.playing ? "Ⅱ" : "▶"}
        </button>
        <span className="whitespace-nowrap">
          {clock(state.time)} / {clock(state.duration)}
        </span>
        <input
          type="range"
          aria-label="재생 위치"
          aria-valuetext={clock(state.time)}
          min={0}
          max={state.duration || 1}
          step="0.01"
          value={state.time}
          disabled={!state.duration}
          onChange={(event) =>
            controls.current?.seek(event.currentTarget.valueAsNumber)
          }
          className="min-w-0 flex-1 accent-white"
        />
        <button
          type="button"
          aria-label={muted ? "소리 켜기" : "음소거"}
          aria-pressed={muted}
          onClick={() => {
            setMuted(!muted);
            controls.current?.mute(!muted);
          }}
          className="min-h-8 whitespace-nowrap"
        >
          {muted ? "소리 켜기" : "음소거"}
        </button>
        <button
          type="button"
          aria-label="전체 화면"
          onClick={() => {
            if (document.fullscreenElement) void document.exitFullscreen();
            else void container.current?.requestFullscreen?.();
          }}
          className="min-h-8 min-w-6 text-lg"
        >
          ⛶
        </button>
      </div>
    </section>
  );
}
