export const ROUTES = {
  home: "/",
  login: "/login",
  /** 로그인 만료로 돌아온 로그인 화면 (안내 문구 표시) */
  loginExpired: "/login?expired=1",
  signup: "/signup",
  findAccount: "/find-account",
  videoCreate: "/videos/new",
  library: "/library",
  libraryVideo: (videoId: string) => `/library/${videoId}`,
  drafts: "/drafts",
  videoAnalysis: (videoId: string) => `/videos/${videoId}/analysis`,
  videoAnalysisResult: (videoId: string) =>
    `/videos/${videoId}/analysis/result`,
  videoStoryboard: (videoId: string) => `/videos/${videoId}/storyboard`,
  videoGeneration: (videoId: string) => `/videos/${videoId}/generation`,
  videoComplete: (videoId: string) => `/videos/${videoId}/complete`,
} as const;
