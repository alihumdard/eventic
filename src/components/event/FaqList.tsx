"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

/** Accordion: one answer open at a time, opening and closing smoothly. */
export function FaqList({ items }: { items: { question: string; answer: string }[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const id = useId();

  return (
    <div className="flex flex-col gap-3">
      {items.map((f, i) => {
        const isOpen = open === i;
        return (
          <div
            key={f.question}
            className={cn(
              "rounded-2xl border bg-white transition-colors duration-300",
              isOpen ? "border-brand-300 bg-brand-50/40" : "border-ink-200 hover:border-brand-200",
            )}
          >
            <h3>
              <button
                type="button"
                id={`${id}-q${i}`}
                aria-expanded={isOpen}
                aria-controls={`${id}-a${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center justify-between gap-4 rounded-2xl px-4 py-4 text-left font-semibold text-ink-900 sm:px-5"
              >
                {f.question}
                <span
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-full transition-all duration-300",
                    isOpen ? "rotate-180 bg-brand-600 text-white" : "bg-brand-50 text-brand-600",
                  )}
                  aria-hidden
                >
                  <ChevronDown className="size-4" />
                </span>
              </button>
            </h3>
            <div
              id={`${id}-a${i}`}
              role="region"
              aria-labelledby={`${id}-q${i}`}
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
              )}
            >
              <div className="overflow-hidden">
                <p className="px-4 pb-4 text-[15px] leading-relaxed text-ink-600 sm:px-5">{f.answer}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
