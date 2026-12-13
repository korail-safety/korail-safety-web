/**
 * 로그인이 만료(401)됐을 때 할 일을 연결하는 고리.
 *
 * shared/api는 라우터·쿼리 캐시를 모르므로, 로그인 후 화면(AuthGuard)이
 * "만료되면 로그인 화면으로 보내기"를 여기에 등록하고 axios 인터셉터가 부른다.
 */
type UnauthorizedHandler = () => void;

let currentHandler: UnauthorizedHandler | null = null;

/** 돌려받은 함수로 해제 */
export function setUnauthorizedHandler(
  handler: UnauthorizedHandler,
): () => void {
  currentHandler = handler;
  return () => {
    if (currentHandler === handler) currentHandler = null;
  };
}

export function notifyUnauthorized() {
  currentHandler?.();
}
