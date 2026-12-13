import { Fragment } from "react";

import { cn } from "@/shared/lib";

interface AppTopBarProps {
  items: readonly string[];
  currentIndex?: number;
}

export function AppTopBar({ items, currentIndex }: AppTopBarProps) {
  return (
    <header className="flex h-12 shrink-0 items-center overflow-x-auto border-b border-canvas bg-white px-5 lg:h-[66px] lg:px-[39px]">
      <nav aria-label="현재 위치">
        <ol className="flex items-center gap-2 text-xs whitespace-nowrap text-ink-secondary">
          {items.map((item, index) => (
            <Fragment key={`${item}-${index}`}>
              {index > 0 && <li aria-hidden="true">›</li>}
              <li
                aria-current={index === currentIndex ? "step" : undefined}
                className={cn(index === currentIndex && "font-bold text-ink")}
              >
                {item}
              </li>
            </Fragment>
          ))}
        </ol>
      </nav>
    </header>
  );
}
