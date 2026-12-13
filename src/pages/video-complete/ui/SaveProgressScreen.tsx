import { FilmIcon } from "@/shared/ui";
import { JobProgressCard, type JobStep } from "@/widgets/job-status";

const SAVE_STEPS: JobStep[] = [
  {
    key: "request",
    label: "저장 요청 접수",
    progressLabel: "저장 요청을 보내고 있어요",
    description: "입력한 제목과 사고 유형을 전송하고 있습니다.",
  },
  {
    key: "render",
    label: "최종 영상 저장",
    progressLabel: "인트로와 본편을 합치고 있어요",
    description:
      "입력한 제목으로 인트로를 만들고, 미리 본 장면과 함께 영상 한 편으로 저장합니다.",
  },
];

const BROWSER_STEPS: JobStep[] = [
  {
    key: "title",
    label: "제목 인트로 만들기",
    progressLabel: "제목 인트로를 붙이고 있어요",
    description: "미리 본 영상 앞에 3초짜리 제목을 붙입니다.",
  },
  {
    key: "upload",
    label: "라이브러리에 저장",
    progressLabel: "완성된 영상을 업로드하고 있어요",
    description: "업로드가 끝나면 라이브러리에서 재생할 수 있어요.",
  },
];

export function SaveProgressScreen({
  accepted,
  preview,
  reconnecting,
  localIntro,
  uploading,
  uploadPercent = 0,
}: {
  accepted: boolean;
  preview: boolean;
  reconnecting: boolean;
  localIntro?: boolean;
  uploading?: boolean;
  /** 완성 영상 업로드 진행률 (0~100) */
  uploadPercent?: number;
}) {
  const steps = localIntro
    ? BROWSER_STEPS
    : preview
      ? SAVE_STEPS
      : SAVE_STEPS.slice(0, 1);
  const currentStep = localIntro
    ? uploading
      ? "upload"
      : "title"
    : accepted
      ? "render"
      : "request";
  return (
    <main className="flex flex-1 flex-col items-center px-5 py-10 sm:px-8 lg:min-h-0 lg:overflow-y-auto lg:[scrollbar-gutter:stable] [&>*]:my-auto">
      <JobProgressCard
        icon={<FilmIcon />}
        title="영상을 저장하고 있어요"
        completedTitle="라이브러리에 저장했어요."
        completedDescription="라이브러리에서 영상을 확인할 수 있어요."
        steps={steps}
        currentStep={currentStep}
        // 다른 진행 화면처럼 채워지는 막대로 보여준다.
        // 브라우저 저장: 제목 붙이기는 20%, 업로드는 실제 업로드 진행률을 50~100%에 맞춘다.
        // 서버 저장: 진행률을 알 수 없어 단계 기준으로 채운다 (값을 넘기지 않으면 카드가 계산)
        progress={
          localIntro ? (uploading ? 50 + uploadPercent / 2 : 20) : undefined
        }
        footnote={
          localIntro
            ? "저장이 끝날 때까지 이 화면을 열어 두세요."
            : reconnecting
              ? "서버 연결을 다시 확인하고 있어요. 연결되면 저장 상태를 표시합니다."
              : accepted
                ? "화면을 나가도 저장은 계속됩니다. 완료된 영상은 라이브러리에서 확인할 수 있어요."
                : "저장이 완료되면 자동으로 알려드릴게요."
        }
      />
    </main>
  );
}
