import type { ReactNode } from "react";

import { cn } from "@/shared/lib";

type AlertVariant = "info" | "warning" | "error";

const variantStyle: Record<
  AlertVariant,
  { container: string; icon: string; iconBg: string }
> = {
  info: {
    container: "border-info-bg bg-info-bg",
    icon: "i",
    iconBg: "bg-primary",
  },
  warning: {
    container: "border-caution-border bg-caution-bg",
    icon: "!",
    iconBg: "bg-caution",
  },
  error: {
    container: "border-danger-border bg-danger-bg",
    icon: "×",
    iconBg: "bg-danger",
  },
};

export interface AlertProps {
  variant?: AlertVariant;
  title: string;
  description?: string;
  /** 버튼 영역 (예: 취소 / 삭제하기) */
  actions?: ReactNode;
  /** 버튼 위치. "end"면 큰 화면에서 오른쪽 끝에 세로 가운데로 (기본 "bottom": 문구 아래) */
  actionsPlacement?: "bottom" | "end";
  className?: string;
}

export function Alert({
  variant = "info",
  title,
  description,
  actions,
  actionsPlacement = "bottom",
  className,
}: AlertProps) {
  const actionsAtEnd = actionsPlacement === "end";
  const style = variantStyle[variant];

  return (
    <div
      role={variant === "info" ? "status" : "alert"}
      className={cn(
        "flex min-h-22 w-full gap-3 items-center rounded-card border px-5 py-4 sm:px-7",
        style.container,
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "-mt-6.5 flex size-5 shrink-0 items-center justify-center rounded-full text-xs leading-none font-bold text-white",
          style.iconBg,
        )}
      >
        {style.icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="text-[15px] leading-5 font-bold text-ink">{title}</p>
        {description && (
          <p className="text-[13px] leading-[1.5] text-ink-secondary">
            {description}
          </p>
        )}
        {actions && !actionsAtEnd && (
          <div className="mt-1 flex gap-2.5">{actions}</div>
        )}
        {/* 오른쪽 끝 배치여도 작은 화면에서는 문구 아래로 */}
        {actions && actionsAtEnd && (
          <div className="mt-1 flex gap-2.5 sm:hidden">{actions}</div>
        )}
      </div>
      {actions && actionsAtEnd && (
        <div className="hidden shrink-0 items-center gap-2.5 self-center sm:flex">
          {actions}
        </div>
      )}
    </div>
  );
}
