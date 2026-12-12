"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { isAxiosError } from "axios";

import {
  generationQueryKey,
  useGenerationStatus,
  useStartStoryboard,
  useStoryboard,
  VIDEO_CREATION_STEP,
  VIDEO_CREATION_STEPS,
} from "@/entities/video";
import {
  REVISION_PROMPT_MAX_LENGTH,
  type SceneRevision,
  useReviseStoryboard,
} from "@/features/revise-storyboard";
import { useSaveVideoDraft } from "@/features/save-video-draft";
import { useStartGeneration } from "@/features/start-generation";
import { getApiErrorCode, type ApiErrorBody } from "@/shared/api";
import { ROUTES } from "@/shared/config";
import { cn, useUnsavedChangesGuard } from "@/shared/lib";
import {
  Alert,
  Button,
  ConfirmDialog,
  InputDialog,
  Pager,
  Textarea,
  Toast,
} from "@/shared/ui";
import { AppTopBar } from "@/widgets/app-top-bar";
import { LeaveWorkDialog } from "@/widgets/leave-work-dialog";

import { SceneNarration } from "./SceneNarration";
import { StoryboardView } from "./StoryboardView";

interface ToastState {
  id: number;
  variant: "success" | "error";
  message: string;
}

type RevisionTab = "image" | "motion";

const REVISION_TABS: { key: RevisionTab; label: string }[] = [
  { key: "image", label: "이미지" },
  { key: "motion", label: "영상 동작" },
];

const CARD = "flex flex-col rounded-card bg-white p-6";

export function VideoStoryboardPage({ videoId }: { videoId: string }) {
  const router = useRouter();
  const { data: storyboard, isError } = useStoryboard(videoId);
  const restart = useStartStoryboard(videoId);
  const revise = useReviseStoryboard(videoId);
  const saveDraft = useSaveVideoDraft(videoId);
  const queryClient = useQueryClient();
  const [confirmTitle, setConfirmTitle] = useState(false);
  const startGeneration = useStartGeneration(videoId);

  const scenes = storyboard?.scenes ?? [];
  const [selectedIndex, setSelectedIndex] = useState(1);
  // 장면 수가 줄어든 경우에도 범위를 벗어나지 않게
  const sceneIndex = Math.min(selectedIndex, Math.max(scenes.length, 1));
  const scene = scenes.find((item) => item.index === sceneIndex);

  // 오른쪽 카드 탭: 이미지(다시 그림) / 영상 동작(이미지는 그대로, 영상 프롬프트만)
  const [tab, setTab] = useState<RevisionTab>("image");
  // 장면마다 따로 쓰는 입력 (장면을 넘겨도 쓰던 내용이 남아 있게)
  const [imagePrompts, setImagePrompts] = useState<Record<number, string>>({});
  // 동작은 고친 장면만 담는다. 없으면 지금 반영된 동작(motionInstruction)을 보여준다
  const [motionDrafts, setMotionDrafts] = useState<Record<number, string>>({});
  // 고치는 중인 나레이션 (한 장면만)
  const [narrationDraft, setNarrationDraft] = useState<{
    index: number;
    text: string;
  } | null>(null);
  const [inputError, setInputError] = useState<string>();
  const [narrationError, setNarrationError] = useState<string>();

  const imagePrompt = imagePrompts[sceneIndex] ?? "";
  const savedMotion = scene?.motionInstruction ?? "";
  const motionPrompt = motionDrafts[sceneIndex] ?? savedMotion;
  // 동작은 이미지가 그대로라 눈에 안 보이므로, 반영됐는지를 안내 문구로 알려준다
  const motionHint =
    motionPrompt.trim() !== savedMotion
      ? "ⓘ 아직 반영되지 않았어요. [동작 반영하기]를 눌러야 영상에 적용돼요."
      : savedMotion
        ? "ⓘ 입력한 동작이 반영돼 있어요. 영상을 만들 때 이 동작으로 만들어요."
        : "ⓘ 입력하지 않으면 AI가 장면에 맞게 동작을 정해요.";
  const editingNarration =
    narrationDraft?.index === sceneIndex ? narrationDraft.text : null;

  const hasUnsent =
    Object.values(imagePrompts).some((text) => text.trim()) ||
    Object.entries(motionDrafts).some(
      ([index, text]) =>
        text.trim() !==
        (scenes.find((item) => item.index === Number(index))
          ?.motionInstruction ?? ""),
    ) ||
    (narrationDraft !== null &&
      narrationDraft.text.trim() !==
        (scenes.find((item) => item.index === narrationDraft.index)
          ?.description ?? ""));
  // "임시저장" 버튼을 눌렀으면 이 화면에서는 다시 묻지 않는다
  // (작업 내용은 서버에 바로 저장되므로, 이후 나갈 때는 쓰다 만 입력만 확인)
  const [draftSaved, setDraftSaved] = useState(false);
  // 사이드바 이동·로그아웃 때는 임시저장/삭제를 묻는다
  const leaveGuard = useUnsavedChangesGuard(hasUnsent, {
    confirmLeave: !draftSaved,
  });

  const [toast, setToast] = useState<ToastState | null>(null);
  const showToast = (variant: ToastState["variant"], message: string) =>
    setToast({ id: Date.now(), variant, message });

  const doneCount = scenes.filter((item) => item.status === "COMPLETED").length;
  const building =
    !storyboard ||
    storyboard.status === "IN_PROGRESS" ||
    scenes.some((item) => item.status === "IN_PROGRESS");
  const completed =
    scenes.length > 0 && scenes.every((item) => item.status === "COMPLETED");
  // 영상 생성 상태 (생성을 시작한 적이 없으면 404라 data가 없다)
  const { data: generation } = useGenerationStatus(videoId);
  // 생성 중에는 장면이 바뀌면 안 되므로 수정을 막는다
  const generating = generation?.status === "IN_PROGRESS";
  const generated = generation?.status === "COMPLETED";
  const sceneBusy = !scene || scene.status === "IN_PROGRESS" || generating;

  const changeScene = (next: number) => {
    setSelectedIndex(next);
    setInputError(undefined);
    setNarrationError(undefined);
  };

  /** 장면 수정 요청을 보낸다. 409(같은 장면 작업 중)는 따로 안내한다 */
  const sendRevision = (
    revision: SceneRevision,
    successMessage: string,
    onDone?: () => void,
  ) =>
    revise.mutate(revision, {
      onSuccess: () => {
        onDone?.();
        showToast("success", successMessage);
      },
      onError: (error) => {
        if (isAxiosError<ApiErrorBody>(error) && getApiErrorCode(error) === "VIDEO_DURATION_EXCEEDED") {
          setNarrationError(error.response?.data.message ?? "인트로를 포함해 30초 안에 들어가도록 내레이션을 줄여 주세요.");
          return;
        }
        showToast(
          "error",
          getApiErrorCode(error) === "STORYBOARD_IN_PROGRESS"
            ? "이 장면은 이미 수정 중이에요. 완료된 뒤 다시 시도해 주세요."
            : "요청에 실패했습니다. 잠시 후 다시 시도해 주세요.",
        );
      },
    });

  const handleReviseImage = () => {
    const text = imagePrompt.trim();
    if (!text) {
      setInputError("수정할 내용을 입력해 주세요.");
      return;
    }
    const target = sceneIndex;
    sendRevision(
      { sceneIndex: target, imageInstruction: text },
      `장면 ${target} 이미지를 다시 그리고 있어요.`,
      () => setImagePrompts((prev) => ({ ...prev, [target]: "" })),
    );
  };

  const handleReviseMotion = () => {
    const text = motionPrompt.trim();
    if (!text) {
      setInputError("영상에서 어떻게 움직일지 입력해 주세요.");
      return;
    }
    if (text === savedMotion) {
      setInputError("지금 반영된 동작과 같아요.");
      return;
    }
    const target = sceneIndex;
    sendRevision(
      { sceneIndex: target, motionInstruction: text },
      `장면 ${target} 영상 동작을 반영하고 있어요. 이미지는 그대로예요.`,
      () =>
        setMotionDrafts((prev) => {
          const next = { ...prev };
          delete next[target];
          return next;
        }),
    );
  };

  // 실패한 장면을 수정 요청 없이 원래 내용으로 다시 만든다 (입력 중인 내용은 건드리지 않는다)
  const handleRegenerateScene = () =>
    sendRevision(
      { sceneIndex, regenerate: true },
      `장면 ${sceneIndex}을 다시 만들고 있어요.`,
    );

  const handleSaveNarration = () => {
    if (!narrationDraft || !scene) return;
    const text = narrationDraft.text.trim();
    if (!text) {
      setNarrationError("나레이션을 입력해 주세요.");
      return;
    }
    // 바뀐 게 없으면 요청 없이 닫는다
    if (text === (scene.description ?? "")) {
      setNarrationDraft(null);
      return;
    }
    sendRevision(
      { sceneIndex: narrationDraft.index, narration: text },
      `장면 ${narrationDraft.index} 나레이션을 바꿨어요.`,
      () => setNarrationDraft(null),
    );
  };

  const handleRetry = () =>
    restart.mutate(undefined, {
      onError: () => showToast("error", "스토리보드를 다시 만들지 못했습니다."),
    });

  const handleNext = (introTitle: string) =>
    startGeneration.mutate(introTitle, {
      onSuccess: () => {
        queryClient.setQueryData(generationQueryKey(videoId), {
          status: "IN_PROGRESS", step: "GENERATE_SCENES", introTitle,
        });
        queryClient.removeQueries({ queryKey: ["videos", videoId, "result"] });
        router.push(ROUTES.videoGeneration(videoId));
      },
      onError: (error) => {
        setConfirmTitle(false);
        // 이미 생성 중이면 진행 화면으로 보낸다
        if (getApiErrorCode(error) === "GENERATION_IN_PROGRESS") {
          router.push(ROUTES.videoGeneration(videoId));
          return;
        }
        showToast(
          "error",
          getApiErrorCode(error) === "STORYBOARD_NOT_READY"
            ? "아직 완성되지 않은 장면이 있어요. 모든 장면이 완성된 뒤 시도해 주세요."
            : "영상 생성을 시작하지 못했습니다. 잠시 후 다시 시도해 주세요.",
        );
      },
    });

  const handleSaveDraft = () =>
    saveDraft.mutate(undefined, {
      onSuccess: () => {
        setDraftSaved(true);
        showToast("success", "임시저장되었습니다.");
      },
      onError: () =>
        showToast(
          "error",
          "임시저장에 실패했습니다. 잠시 후 다시 시도해 주세요.",
        ),
    });

  return (
    <>
      <AppTopBar
        items={VIDEO_CREATION_STEPS}
        currentIndex={VIDEO_CREATION_STEP.storyboard}
      />
      <div className="flex flex-1 flex-col lg:min-h-0 lg:overflow-y-auto lg:[scrollbar-gutter:stable]">
        <main className="mx-auto flex w-full max-w-[1280px] 2xl:max-w-[1600px] flex-1 flex-col px-5 pt-6 pb-8 sm:px-6 lg:px-[35px] lg:pt-[33px]">
          <h1 className="text-2xl font-bold text-ink sm:text-[28px]">
            스토리보드 확인
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            AI가 만든 장면을 한 장씩 넘겨보며, 장면마다 수정 요청을 할 수
            있어요.
          </p>

          {generating && (
            <Alert
              className="mt-5 min-h-0"
              actionsPlacement="end"
              title="영상을 만들고 있어요"
              description="생성이 끝날 때까지 장면을 수정할 수 없어요."
              actions={
                <Button
                  size="xs"
                  onClick={() => router.push(ROUTES.videoGeneration(videoId))}
                >
                  진행 화면 보기
                </Button>
              }
            />
          )}
          {generated && (
            <Alert
              className="mt-5 min-h-0"
              actionsPlacement="end"
              title="완성된 영상이 있어요"
              description="장면을 고쳐서 다시 생성하면 새 영상으로 바뀌어요."
              actions={
                <Button
                  size="xs"
                  variant="secondary"
                  onClick={() => router.push(ROUTES.videoComplete(videoId))}
                >
                  완성된 영상 보기
                </Button>
              }
            />
          )}

          {/* 왼쪽: 세로 장면 이미지에 맞춘 좁은 카드(380px), 오른쪽: 수정 카드가 나머지 */}
          <div className="mt-6 grid gap-6 lg:grid-cols-[380px_1fr]">
            {/* 왼쪽: 스토리보드 카드 */}
            <div className="flex flex-col gap-3">
              <section className={CARD}>
                {/* 만드는 중 진행 개수는 이미지 위 오른쪽 위에 작게 띄운다 (줄을 차지하지 않아 화면이 밀리지 않게) */}
                <div className="relative">
                  {building && scenes.length > 0 && (
                    <span className="absolute top-2.5 right-2 z-10 rounded-full bg-black/30 px-2.5 py-1 text-[10px] font-semibold text-white tabular-nums">
                      {doneCount}/{scenes.length} 완성
                    </span>
                  )}
                  {isError ? (
                    <div className="mx-auto flex aspect-[9/16] w-full max-w-[340px] items-center justify-center rounded-control bg-canvas/70 px-4 text-center text-sm text-danger">
                      스토리보드를 불러오지 못했습니다.
                    </div>
                  ) : (
                    <StoryboardView
                      storyboard={storyboard}
                      sceneIndex={sceneIndex}
                      retrying={restart.isPending}
                      onRetry={handleRetry}
                      onRegenerateScene={handleRegenerateScene}
                      regenerateDisabled={sceneBusy || revise.isPending}
                    />
                  )}
                </div>
                <Pager
                  page={sceneIndex}
                  total={scenes.length}
                  onChange={changeScene}
                  label="스토리보드 장면"
                  fullWidth
                  className="mt-5 mx-auto max-w-[340px]"
                />
              </section>
            </div>

            {/* lg:h-0 + min-h-full: 오른쪽 카드는 줄 높이에 영향을 주지 않고 왼쪽 스토리보드 카드 높이에 맞춘다 */}
            <section className={`${CARD} lg:h-0 lg:min-h-full`}>
              <h2 className="text-xl font-bold text-ink">
                장면 수정
                {scene && (
                  <span className="text-primary"> · 장면 {sceneIndex}</span>
                )}
              </h2>

              {/* 나레이션: 탭 위에 두고 연필 아이콘으로 그 자리에서 고친다 */}
              {scene && (
                <div className="mt-4">
                  <SceneNarration
                    scene={scene}
                    editable={!sceneBusy && !revise.isPending}
                    draft={editingNarration}
                    maxLength={REVISION_PROMPT_MAX_LENGTH}
                    saving={revise.isPending}
                    error={narrationError}
                    onEdit={() => {
                      setNarrationError(undefined);
                      setNarrationDraft({
                        index: sceneIndex,
                        text: scene.description ?? "",
                      });
                    }}
                    onChange={(text) => {
                      setNarrationDraft({ index: sceneIndex, text });
                      if (narrationError) setNarrationError(undefined);
                    }}
                    onCancel={() => {
                      setNarrationDraft(null);
                      setNarrationError(undefined);
                    }}
                    onSave={handleSaveNarration}
                  />
                </div>
              )}

              <div
                role="tablist"
                aria-label="수정할 항목"
                className="relative mt-4 flex border-b border-canvas"
              >
                {REVISION_TABS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.key}
                    onClick={() => {
                      setTab(item.key);
                      setInputError(undefined);
                    }}
                    // 탭 두 개가 줄을 반씩 나눠 쓴다
                    className={cn(
                      "flex-1 cursor-pointer pb-3 -mt-1 text-center text-[16px] font-bold transition-colors",
                      tab === item.key
                        ? "text-primary"
                        : "text-ink-disabled hover:text-primary",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
                {/* 선택 표시 선: 하나만 두고 선택된 탭 쪽으로 미끄러지듯 옮긴다 (살짝 튕기는 곡선) */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-[-1px] left-0 h-0.5 bg-primary transition-transform duration-300 ease-[cubic-bezier(0.34,1.3,0.64,1)]"
                  style={{
                    width: `${100 / REVISION_TABS.length}%`,
                    transform: `translateX(${REVISION_TABS.findIndex((item) => item.key === tab) * 100}%)`,
                  }}
                />
              </div>

              {tab === "image" ? (
                <Textarea
                  key="image"
                  className="mt-4"
                  rows={8}
                  aria-label={`장면 ${sceneIndex} 이미지 수정 요청`}
                  placeholder={
                    "이 장면 이미지에서 바꾸고 싶은 점을 입력해 주세요.\n예시) 기관사가 무전기를 들고 있는 모습으로 바꿔 줘."
                  }
                  value={imagePrompt}
                  maxLength={REVISION_PROMPT_MAX_LENGTH}
                  error={inputError}
                  disabled={sceneBusy}
                  onChange={(event) => {
                    const value = event.target.value;
                    setImagePrompts((prev) => ({
                      ...prev,
                      [sceneIndex]: value,
                    }));
                    if (inputError) setInputError(undefined);
                  }}
                />
              ) : (
                <Textarea
                  key="motion"
                  className="mt-4"
                  rows={8}
                  aria-label={`장면 ${sceneIndex} 영상 동작`}
                  placeholder={
                    "영상에서 인물이나 카메라가 어떻게 움직일지 입력해 주세요.\n예시) 기관사가 천천히 고개를 돌려 승강장을 확인한다."
                  }
                  value={motionPrompt}
                  maxLength={REVISION_PROMPT_MAX_LENGTH}
                  error={inputError}
                  disabled={sceneBusy}
                  onChange={(event) => {
                    const value = event.target.value;
                    setMotionDrafts((prev) => ({
                      ...prev,
                      [sceneIndex]: value,
                    }));
                    if (inputError) setInputError(undefined);
                  }}
                />
              )}

              {/* 안내 문구 + 버튼은 카드 아래에 붙인다 (입력창 에러 문구와 겹치지 않게) */}
              <div className="mt-auto flex flex-col gap-2 pt-4">
                <Button
                  className="self-end px-6"
                  disabled={sceneBusy || revise.isPending}
                  onClick={
                    tab === "image" ? handleReviseImage : handleReviseMotion
                  }
                >
                  {revise.isPending
                    ? "요청 중..."
                    : tab === "image"
                      ? "이미지 수정하기"
                      : "동작 반영하기"}
                </Button>
                <p className="ml-auto text-right text-[11px] text-ink-secondary">
                  {generating
                    ? "ⓘ 영상을 만드는 동안에는 장면을 수정할 수 없어요."
                    : sceneBusy
                      ? "ⓘ 장면을 만드는 동안에는 수정할 수 없어요."
                      : tab === "image"
                        ? `ⓘ 이 장면(${sceneIndex}번) 이미지만 다시 그려요. 다른 장면은 그대로예요.`
                        : motionHint}
                </p>
              </div>
            </section>
          </div>

          <div className="mt-6 flex shrink-0 flex-col gap-2.5 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={() =>
                leaveGuard.guard(() =>
                  router.push(ROUTES.videoAnalysisResult(videoId)),
                )
              }
            >
              이전
            </Button>
            <Button
              variant="secondary"
              disabled={saveDraft.isPending}
              onClick={handleSaveDraft}
            >
              {saveDraft.isPending ? "저장 중..." : "임시저장"}
            </Button>
            {generating ? (
              // 이미 생성 중이면 새로 시작하지 않고 진행 화면으로
              <Button
                onClick={() => router.push(ROUTES.videoGeneration(videoId))}
              >
                생성 진행 화면 보기
              </Button>
            ) : (
              <Button
                disabled={!completed || startGeneration.isPending}
                onClick={() => leaveGuard.guard(() => setConfirmTitle(true))}
              >
                {startGeneration.isPending
                  ? "요청 중..."
                  : generated
                    ? "영상 다시 생성하기"
                    : "다음 단계: 영상 생성"}
              </Button>
            )}
          </div>
        </main>
      </div>

      {confirmTitle && (
        <InputDialog
          open
          title="인트로에 표시할 제목을 확인해 주세요"
          label="영상 제목"
          defaultValue={generation?.introTitle ?? storyboard?.suggestedTitle ?? ""}
          maxLength={100}
          pending={startGeneration.isPending}
          pendingLabel="생성 요청 중..."
          confirmLabel="이 제목으로 영상 생성"
          onCancel={() => {
            if (!startGeneration.isPending) setConfirmTitle(false);
          }}
          onConfirm={handleNext}
        />
      )}

      <LeaveWorkDialog
        open={leaveGuard.reason === "leave"}
        videoId={videoId}
        hasUnsavedInput={hasUnsent}
        onLeave={leaveGuard.confirm}
        onCancel={leaveGuard.cancel}
      />

      <ConfirmDialog
        open={leaveGuard.reason === "dirty"}
        title="보내지 않은 수정 내용이 있습니다"
        description="지금 나가면 입력한 수정 내용이 사라져요. 그래도 나가시겠어요?"
        cancelLabel="계속 작성"
        confirmLabel="나가기"
        danger
        onCancel={leaveGuard.cancel}
        onConfirm={leaveGuard.confirm}
      />

      {toast && (
        <div className="fixed right-5 bottom-5 left-5 z-50 flex justify-end lg:left-auto lg:w-[720px]">
          <Toast
            key={toast.id}
            variant={toast.variant}
            message={toast.message}
            duration={4000}
            onClose={() => setToast(null)}
          />
        </div>
      )}
    </>
  );
}
