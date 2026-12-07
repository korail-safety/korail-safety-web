"use client";

import { useId, type Ref, type TextareaHTMLAttributes } from "react";

import { cn } from "@/shared/lib";

import { FieldError } from "../field-error";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  /** false면 에러가 없을 때 메시지 자리를 비워두지 않는다. (기본 true) */
  reserveErrorSpace?: boolean;
  /** maxLength가 있을 때 글자 수 위치. "inside"면 입력칸 안 오른쪽 아래 (기본 "below": 칸 아래) */
  counterPosition?: "below" | "inside";
  ref?: Ref<HTMLTextAreaElement>;
}

export function Textarea({
  label,
  error,
  reserveErrorSpace = true,
  counterPosition = "below",
  id,
  rows = 4,
  className,
  maxLength,
  value,
  ...props
}: TextareaProps) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const errorId = `${textareaId}-error`;
  const counter =
    maxLength !== undefined
      ? `${String(value ?? "").length}/${maxLength}`
      : null;
  const counterInside = counter !== null && counterPosition === "inside";

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      {label && (
        <label htmlFor={textareaId} className="text-sm font-bold text-ink">
          {label}
        </label>
      )}
      <div className="relative">
        <textarea
          id={textareaId}
          rows={rows}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            "w-full resize-none rounded-control border bg-white px-4 py-[15px] text-sm leading-[1.5] text-ink outline-none transition-[color,background-color,border-color,box-shadow]",
            "placeholder:text-ink-secondary",
            "disabled:cursor-not-allowed disabled:bg-surface-disabled disabled:text-ink-disabled",
            error
              ? "border-danger"
              : "border-canvas focus:border-primary focus:ring-1 focus:ring-primary",
            // 글자 수가 칸 안에 있으면 마지막 줄과 겹치지 않게 아래 여백을 더 둔다
            counterInside && "pb-7",
          )}
          maxLength={maxLength}
          value={value}
          {...props}
        />
        {counterInside && (
          <span
            aria-live="polite"
            className="pointer-events-none absolute right-3 bottom-3 text-2xs text-ink-secondary"
          >
            {counter}
          </span>
        )}
      </div>
      {/* maxLength가 있으면 에러 문구 오른쪽에 "현재/최대" 글자 수를 보여준다 */}
      {counter !== null && !counterInside ? (
        <div className="flex items-start gap-3 -mt-1">
          <FieldError
            id={errorId}
            message={error}
            reserveSpace={reserveErrorSpace}
            className="min-w-0 flex-1"
          />
          <span
            aria-live="polite"
            className="shrink-0 text-2xs leading-3 text-ink-secondary"
          >
            {counter}
          </span>
        </div>
      ) : (
        <FieldError
          id={errorId}
          message={error}
          reserveSpace={reserveErrorSpace}
        />
      )}
    </div>
  );
}
