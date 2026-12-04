import { redirect } from "next/navigation";

import { ROUTES } from "@/shared/config";

// 홈 화면 없이 바로 보고서 업로드로 이동한다.
// 로그인하지 않았으면 그 화면의 AuthGuard가 /login 으로 보낸다
export default function RootPage() {
  redirect(ROUTES.videoCreate);
}
