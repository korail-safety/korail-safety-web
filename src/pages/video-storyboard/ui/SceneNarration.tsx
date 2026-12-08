import type { StoryboardScene } from "@/entities/video";
import { Button, PencilIcon, Textarea } from "@/shared/ui";

interface SceneNarrationProps {
  scene: StoryboardScene;
  /** 연필 아이콘을 보여줄지 (장면을 만드는 중·영상 생성 중이면 false) */
  editable?: boolean;
  /** 고치는 중인 나레이션. null이면 보기 모드 */
  draft: string | null;
  maxLength: number;
  saving?: boolean;
  error?: string;
  onEdit: () => void;
  onChange: (text: string) => void;
  onCancel: () => void;
  onSave: () => void;
}

/** 장면 나레이션 (수정 카드 맨 위). 연필 아이콘을 누르면 그 자리에서 고친다 (AI 없이 바로 저장) */
export function SceneNarration({
  scene,
  editable,
  draft,
  maxLength,
  saving,
  error,
  onEdit,
  onChange,
  onCancel,
  onSave,
}: SceneNarrationProps) {
  return (
    <div className="rounded-control bg-page  p-5 text-[14px] leading-relaxed mb-2 ">
      <p className="text-xs font-bold text-ink-secondary">
        나레이션
        {scene.durationSec !== null && (
          <span className="font-normal"> · 예상 {scene.durationSec}초</span>
        )}
      </p>

      {draft !== null ? (
        <div className="mt-3 flex flex-col gap-2">
          <Textarea
            rows={4}
            autoFocus
            aria-label={`장면 ${scene.index} 나레이션`}
            value={draft}
            maxLength={maxLength}
            counterPosition="inside"
            error={error}
            disabled={saving}
            onChange={(event) => onChange(event.target.value)}
          />
          <div className="-mt-5 flex justify-end gap-2">
            <Button
              size="xs"
              variant="secondary"
              disabled={saving}
              onClick={onCancel}
            >
              취소
            </Button>
            <Button size="xs" disabled={saving} onClick={onSave}>
              {saving ? "저장 중..." : "저장"}
            </Button>
          </div>
        </div>
      ) : (
        <p className="mt-1 text-ink">
          {scene.description}
          {/* 문장 끝 수정 버튼 (연필 아이콘) */}
          {editable && (
            <button
              type="button"
              onClick={onEdit}
              aria-label="나레이션 수정"
              title="나레이션 수정"
              className="ml-1.5 inline-flex cursor-pointer items-center align-middle text-ink-secondary hover:text-primary focus-visible:text-primary"
            >
              <PencilIcon width={13} height={13} />
            </button>
          )}
        </p>
      )}
    </div>
  );
}
