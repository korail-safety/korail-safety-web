import axios, { isAxiosError } from "axios";

import { env } from "@/shared/config";

import { mockAdapter } from "./mock/mockAdapter";
import { notifyUnauthorized } from "./unauthorized";

/**
 * 401이어도 "로그인 만료"로 보지 않는 요청
 * - 로그인: 아이디·비밀번호가 틀린 것
 * - 내 정보: 로그인 여부 확인용이라 AuthGuard가 직접 처리한다 (처음부터 로그인 안 한 경우)
 */
const AUTH_CHECK_URLS = ["/auth/login", "/auth/me"];

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 10_000,
  headers: {
    "Content-Type": "application/json",
  },
  // 로그인 토큰은 서버가 httpOnly 쿠키로 내려준다. 요청마다 쿠키를 같이 보낸다
  withCredentials: true,
  // 백엔드 없이 화면 확인용 (NEXT_PUBLIC_API_MOCK=true)
  ...(env.useMockApi && { adapter: mockAdapter }),
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // 쓰는 중에 로그인(쿠키)이 만료되면 어느 화면에서든 로그인 화면으로 보낸다
    if (
      isAxiosError(error) &&
      error.response?.status === 401 &&
      !AUTH_CHECK_URLS.includes(error.config?.url ?? "")
    ) {
      notifyUnauthorized();
    }
    return Promise.reject(error);
  },
);
