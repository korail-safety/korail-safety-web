"use client";

import { useEffect, useId, useRef } from "react";

import { Button } from "@/shared/ui";

import { TERMS_EFFECTIVE_DATE, TERMS_SECTIONS } from "../model/terms";

interface TermsDialogProps {
  open: boolean;
  /** 닫기 (동의 여부는 바꾸지 않는다) */
  onClose: () => void;
  /** "동의하기": 체크박스까지 체크하고 닫는다 */
  onAgree: () => void;
}

/** 이용약관 및 개인정보 수집 동의 내용 보기 */
export function TermsDialog({ open, onClose, onAgree }: TermsDialogProps) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-5">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 animate-fade-in bg-black/40"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[85dvh] w-full max-w-[600px] animate-fade-in flex-col rounded-card bg-white p-7 shadow-xl"
      >
        <h2 id={titleId} className="text-lg font-bold text-ink">
          이용약관 및 개인정보 수집 동의
        </h2>
        <p className="mt-1 text-xs text-ink-secondary">
          시행일: {TERMS_EFFECTIVE_DATE}
        </p>

        {/* 내용이 길면 이 영역만 스크롤 */}
        <div className="mt-4 min-h-0 flex-1 overflow-y-auto rounded-control bg-canvas/40 p-4">
          {TERMS_SECTIONS.map((section) => (
            <section key={section.title} className="not-first:mt-5">
              <h3 className="text-sm font-bold text-ink">{section.title}</h3>
              <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-[13px] leading-relaxed text-ink-secondary">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <Button
            ref={closeRef}
            variant="secondary"
            className="w-full px-4"
            onClick={onClose}
          >
            닫기
          </Button>
          <Button className="w-full px-4" onClick={onAgree}>
            동의하기
          </Button>
        </div>
      </div>
    </div>
  );
}
