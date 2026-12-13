import type { VideoResultResponse } from "@/entities/video";

export type PreviewScene = NonNullable<VideoResultResponse["scenes"]>[number];

export interface PlaybackState {
  time: number;
  duration: number;
  scene: number;
  caption: string;
  heading?: string | null;
  playing: boolean;
  waiting: boolean;
  failed: boolean;
}

export const initialPlayback: PlaybackState = {
  time: 0,
  duration: 0,
  scene: 0,
  caption: "",
  playing: false,
  waiting: true,
  failed: false,
};

/** One clock drives the clip, recorded narration and captions, including the final still of a short clip. */
export function createPreviewPlayback(
  scenes: PreviewScene[],
  videos: HTMLVideoElement[],
  voices: HTMLAudioElement[][],
  update: (state: PlaybackState) => void,
) {
  let time = 0;
  let playing = false;
  let failed = false;
  let muted = voices.flat()[0]?.muted ?? videos[0].muted;
  let frame = 0;
  let last = performance.now();
  let disposed = false;
  let selectedVideo: HTMLVideoElement | undefined;
  let selectedVoice: HTMLAudioElement | undefined;
  const media = [...videos, ...voices.flat()];
  const pending = new Set<HTMLMediaElement>();
  let activated = false;
  let previous: PlaybackState | undefined;
  let advancing = false;
  let nextBoundary = 0;

  function pauseMedia() {
    selectedVideo?.pause();
    selectedVoice?.pause();
  }

  function fail() {
    if (disposed) return;
    failed = true;
    playing = false;
    pauseMedia();
    refresh();
  }

  function playMedia(element: HTMLMediaElement) {
    if (!element.paused || element.ended || pending.has(element)) return;
    pending.add(element);
    void element
      .play()
      .catch((error: DOMException) => {
        if (
          error.name !== "AbortError" &&
          playing &&
          (element === selectedVideo || element === selectedVoice)
        )
          fail();
      })
      .finally(() => pending.delete(element));
  }

  function align(element: HTMLMediaElement, target: number, force: boolean) {
    if (element.readyState < 1 || element.seeking) return;
    if (Math.abs(element.currentTime - target) > (force ? 0.015 : 0.16)) {
      element.currentTime = target;
    }
  }

  function refresh(forceSeek = false) {
    if (disposed) return;
    cancelAnimationFrame(frame);
    const now = performance.now();
    if (playing && advancing && !forceSeek) {
      time = Math.min(nextBoundary, time + Math.max(0, (now - last) / 1000));
    }
    advancing = false;
    last = now;
    const lengths = scenes.map(
      (scene, i) => scene.durationSec || videos[i].duration,
    );
    const duration = lengths.every((n) => Number.isFinite(n) && n > 0)
      ? lengths.reduce((sum, n) => sum + n, 0)
      : 0;
    time = Math.min(time, duration);
    let index = 0;
    let start = 0;
    while (index + 1 < scenes.length && time >= start + lengths[index]) {
      start += lengths[index];
      index += 1;
    }
    const local = time - start;
    const scene = scenes[index];
    const video = videos[index];
    const speed =
      Number.isFinite(video.duration) && lengths[index] > 0
        ? Math.max(1, video.duration / lengths[index])
        : 1;
    const sourceTime = local * speed;
    const hold =
      Number.isFinite(video.duration) && sourceTime >= video.duration - 0.025;
    const cueIndex = scene.narration.findLastIndex(
      (cue) => cue.start <= local + 0.00001,
    );
    const cue = scene.narration[cueIndex];
    const voice =
      cue && local + 0.00001 < cue.start + cue.seconds
        ? voices[index][cueIndex]
        : undefined;

    if (selectedVideo !== video) selectedVideo?.pause();
    if (selectedVoice !== voice) selectedVoice?.pause();
    const changed = selectedVideo !== video;
    const voiceChanged = selectedVoice !== voice;
    selectedVideo = video;
    selectedVoice = voice;
    video.muted = muted || !!scene.narration.length;
    if (video.readyState >= 1) {
      if (video.playbackRate !== speed) video.playbackRate = speed;
      align(
        video,
        Math.min(sourceTime, Math.max(0, video.duration - 0.02)),
        forceSeek || changed,
      );
    }
    if (voice) {
      voice.muted = muted;
      align(voice, Math.max(0, local - cue.start), forceSeek || voiceChanged);
    }
    const waiting =
      !duration ||
      video.readyState < (hold || video.ended ? 2 : 3) ||
      video.seeking ||
      (!!voice && ((!voice.ended && voice.readyState < 3) || voice.seeking));
    if (time >= duration && duration) playing = false;
    if (!playing || waiting || failed) {
      pauseMedia();
    } else {
      if (hold) video.pause();
      else playMedia(video);
      if (voice) playMedia(voice);
    }
    const state = {
      time,
      duration,
      scene: index,
      playing,
      waiting,
      failed,
      caption: cue?.text ?? (scene.narration.length ? "" : scene.description),
      heading: cue?.heading ?? scene.sectionHeading,
    };
    if (
      !previous ||
      forceSeek ||
      Math.floor(time * 10) !== Math.floor(previous.time * 10) ||
      state.duration !== previous.duration ||
      state.scene !== previous.scene ||
      state.caption !== previous.caption ||
      state.playing !== previous.playing ||
      state.waiting !== previous.waiting ||
      state.failed !== previous.failed
    ) {
      update(state);
      previous = state;
    }
    if (playing && !failed) {
      // Do not run ahead of media that is buffering or waiting for play() to resolve.
      if (
        !waiting &&
        (hold || (!video.paused && video.readyState >= 3) || video.ended) &&
        (!voice || (!voice.paused && voice.readyState >= 3) || voice.ended)
      ) {
        advancing = true;
        nextBoundary =
          start +
          (voice
            ? cue.start + cue.seconds
            : (scene.narration[cueIndex + 1]?.start ?? lengths[index]));
      }
      frame = requestAnimationFrame(() => refresh());
    }
  }
  const loaded = () => {
    if (!playing) refresh(true);
  };
  for (const element of media) {
    element.addEventListener("loadeddata", loaded);
    element.addEventListener("seeked", loaded);
    element.addEventListener("error", fail);
  }
  refresh();
  const pause = () => {
    playing = false;
    refresh();
  };
  const onVisibility = () => {
    if (document.hidden) pause();
  };
  document.addEventListener("visibilitychange", onVisibility);

  return {
    toggle() {
      if (playing) return pause();
      if (failed) {
        failed = false;
        for (const element of media) if (element.error) element.load();
      }
      const total = scenes.reduce(
        (sum, scene, i) => sum + (scene.durationSec || videos[i].duration),
        0,
      );
      if (time >= total) time = 0;
      if (!activated) {
        // Some mobile browsers require a user gesture per audible media element.
        for (const element of media) {
          if (!element.muted && element.paused) {
            void element.play().catch(() => {});
            element.pause();
          }
        }
        activated = true;
      }
      last = performance.now();
      playing = true;
      refresh(true);
    },
    seek(value: number) {
      time = Math.max(0, value);
      last = performance.now();
      refresh(true);
    },
    mute(value: boolean) {
      muted = value;
      refresh();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibility);
      for (const element of media) {
        element.removeEventListener("loadeddata", loaded);
        element.removeEventListener("seeked", loaded);
        element.removeEventListener("error", fail);
        element.pause();
      }
    },
  };
}
