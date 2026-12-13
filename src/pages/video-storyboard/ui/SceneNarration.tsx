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

/**
 * 장면 나레이션 (수정 카드 맨 위). 연필 아이콘을 누르면 그 자리에서 고친다.
 * 길이 제한은 서버가 판단하고, 거절하면 그 안내 문구를 입력칸 아래에 보여준다.
 */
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
            // 빨간 테두리만 Textarea에 맡기고, 문구는 아래 줄에 버튼과 나란히 따로 보여준다
            // (서버 안내 문구가 길어서 한 줄로 잘리지 않게)
            className="[&>p]:hidden"
            error={error}
            disabled={saving}
            onChange={(event) => onChange(event.target.value)}
          />
          <div className="flex items-start gap-2">
            <p
              aria-live="polite"
              className="-mt-1.5 min-w-0 flex-1 text-2xs leading-4 text-danger"
            >
              {error}
            </p>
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
