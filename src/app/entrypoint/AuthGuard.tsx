"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { isUnauthorized, useMe } from "@/entities/session";
import { setUnauthorizedHandler } from "@/shared/api";
import { ROUTES } from "@/shared/config";

/**
 * 로그인 후 화면을 감싼다.
 * - 로그인 확인(/auth/me)이 끝나기 전에는 화면을 그리지 않는다 (로그인 안 한 사용자에게 화면이 보이지 않게)
 * - 로그인하지 않았으면 로그인 화면으로 보낸다
 * - 쓰는 중에 로그인이 만료돼 어떤 API든 401이 오면 "만료" 안내와 함께 로그인 화면으로 보낸다
 *   (이전 사용자 데이터 캐시는 다음 로그인 때 비운다)
 */
export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data: me, error } = useMe();
  const unauthorized = isUnauthorized(error);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (unauthorized && !expired) router.replace(ROUTES.login);
  }, [unauthorized, expired, router]);

  useEffect(
    () =>
      setUnauthorizedHandler(() => {
        setExpired(true);
        router.replace(ROUTES.loginExpired);
      }),
    [router],
  );

  // 확인 중이거나, 로그인 안 했거나, 만료돼 이동 중이면 아무것도 보여주지 않는다
  // (서버 오류 등 401이 아닌 실패는 화면을 보여주고 각 화면의 에러 처리에 맡긴다)
  if (expired || unauthorized || (!me && !error)) return null;
  return <>{children}</>;
}
