"use client";

import { useState } from "react";
import type { VideoResultResponse } from "@/entities/video";
import { Button, VideoPlayer } from "@/shared/ui";

export function ScenePreview({
  scenes,
}: {
  scenes: NonNullable<VideoResultResponse["scenes"]>;
}) {
  const [selected, setSelected] = useState(0);
  const scene = scenes[selected] ?? scenes[0];
  return (
    <section
      aria-label="장면 미리보기"
      className="mx-auto w-full max-w-[320px]"
    >
      <VideoPlayer
        key={scene.index}
        src={scene.videoUrl}
        className="aspect-[9/16] w-full"
      />
      <div className="mt-3 flex items-center justify-between gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={selected === 0}
          onClick={() => setSelected(selected - 1)}
        >
          이전 장면
        </Button>
        <span aria-live="polite">
          장면 {scene.index} / {scenes.length}
        </span>
        <Button
          size="sm"
          variant="secondary"
          disabled={selected >= scenes.length - 1}
          onClick={() => setSelected(selected + 1)}
        >
          다음 장면
        </Button>
      </div>
      {scene.narration.length ? (
        scene.narration.map((cue, i) => (
          <div key={scene.index + "-" + i} className="mt-3">
            <p className="mb-1 text-sm">{cue.text}</p>
            <audio
              controls
              preload="none"
              src={cue.audioUrl}
              aria-label={`장면 ${scene.index} 내레이션 ${i + 1}`}
              className="w-full"
            />
          </div>
        ))
      ) : (
        <p className="mt-3 text-sm">{scene.description}</p>
      )}
    </section>
  );
}
