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

export function SaveProgressScreen({
  accepted,
  preview,
  reconnecting,
}: {
  accepted: boolean;
  preview: boolean;
  reconnecting: boolean;
}) {
  return (
    <main className="flex flex-1 flex-col items-center px-5 py-10 sm:px-8 lg:min-h-0 lg:overflow-y-auto lg:[scrollbar-gutter:stable] [&>*]:my-auto">
      <JobProgressCard
        icon={<FilmIcon />}
        title="영상을 저장하고 있어요"
        completedTitle="라이브러리에 저장했어요."
        completedDescription="라이브러리에서 영상을 확인할 수 있어요."
        steps={preview ? SAVE_STEPS : SAVE_STEPS.slice(0, 1)}
        currentStep={accepted ? "render" : "request"}
        progress="indeterminate"
        footnote={
          reconnecting
            ? "서버 연결을 다시 확인하고 있어요. 연결되면 저장 상태를 표시합니다."
            : accepted
              ? "화면을 나가도 저장은 계속됩니다. 완료된 영상은 라이브러리에서 확인할 수 있어요."
              : "저장이 완료되면 자동으로 알려드릴게요."
        }
      />
    </main>
  );
}
