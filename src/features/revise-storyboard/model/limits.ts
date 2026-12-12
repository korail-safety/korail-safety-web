/** 장면 수정 프롬프트 최대 글자 수 (서버 StoryboardRevisionRequest와 같은 값) */
export const REVISION_PROMPT_MAX_LENGTH = 500;

/**
 * 나레이션 예상 길이 계산 (서버 storyboard_service.CHARS_PER_SECOND와 같은 값).
 * 서버도 나레이션을 고치면 "글자 수 ÷ 4"(버림, 최소 2초)로 예상 초를 정한다.
 */
export const NARRATION_CHARS_PER_SECOND = 4;

/**
 * 나레이션 최대 길이(초). 장면 영상보다 나레이션이 길면 영상이 반복 재생돼서 막는다.
 * 10초 = 43자까지 (44자부터 11초)
 */
export const NARRATION_MAX_SECONDS = 10;

/** 나레이션 예상 초 (서버 계산과 같게: 공백 포함 글자 수 ÷ 4, 버림, 최소 2초) */
export function estimateNarrationSeconds(text: string) {
  return Math.max(2, Math.floor(text.length / NARRATION_CHARS_PER_SECOND));
}
