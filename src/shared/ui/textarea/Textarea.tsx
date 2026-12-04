"use client";

import { useId, type Ref, type TextareaHTMLAttributes } from "react";

import { cn } from "@/shared/lib";

import { FieldError } from "../field-error";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  /** false면 에러가 없을 때 메시지 자리를 비워두지 않는다. (기본 true) */
  reserveErrorSpace?: boolean;
  ref?: Ref<HTMLTextAreaElement>;
}

export function Textarea({
  label,
  error,
  reserveErrorSpace = true,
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

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      {label && (
        <label htmlFor={textareaId} className="text-sm font-bold text-ink">
          {label}
        </label>
      )}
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
        )}
        maxLength={maxLength}
        value={value}
        {...props}
      />
      {/* maxLength가 있으면 에러 문구 오른쪽에 "현재/최대" 글자 수를 보여준다 */}
      {maxLength !== undefined ? (
        <div className="flex items-start gap-3">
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
            {String(value ?? "").length}/{maxLength}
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
