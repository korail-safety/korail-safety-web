import {
  ANALYSIS_STEP,
  ANALYSIS_STEP_ORDER,
  GENERATION_STEP,
  GENERATION_STEP_ORDER,
} from "./enums";

/** 진행 카드에 넘길 단계 목록 (key + 문구) */
export const ANALYSIS_JOB_STEPS = ANALYSIS_STEP_ORDER.map((key) => ({
  key,
  ...ANALYSIS_STEP[key],
}));

export const GENERATION_JOB_STEPS = GENERATION_STEP_ORDER.map((key) => ({
  key,
  ...GENERATION_STEP[key],
}));

export const PREVIEW_JOB_STEPS = [
  { key: "PREPARE_SCENES", ...GENERATION_STEP.GENERATE_SCENES },
  {
    key: "PREPARE_NARRATION",
    label: "내레이션·자막 준비",
    progressLabel: "내레이션·자막 준비 중",
    description: "장면별 내레이션과 자막의 재생 정보를 준비하고 있어요.",
  },
  {
    key: "PREVIEW_READY",
    label: "본편 미리보기 불러오기",
    progressLabel: "본편 미리보기 불러오는 중",
    description: "플레이어에서 재생할 영상과 음성 정보를 불러오고 있어요.",
  },
] as const;

export type PreviewStep = (typeof PREVIEW_JOB_STEPS)[number]["key"];
