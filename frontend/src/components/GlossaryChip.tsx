import { useEffect, useRef, useState } from "react";
import { HelpCircle, X } from "lucide-react";
import { GLOSSARY } from "../data/trustgraphData";

interface GlossaryChipProps {
  termKey: keyof typeof GLOSSARY;
  label?: string;
  plainMode: boolean;
  tone?: "light" | "dark";
}

export function GlossaryChip({
  termKey,
  label,
  plainMode,
  tone = "light",
}: GlossaryChipProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const entry = GLOSSARY[termKey];

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  if (!entry) return null;

  return (
    <span ref={wrapRef} className="relative inline-flex items-center align-middle">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
          tone === "dark"
            ? "border-[rgba(245,246,244,0.3)] text-stone hover:border-copper hover:bg-[rgba(184,78,39,0.22)]"
            : "border-[rgba(18,53,44,0.22)] text-pine bg-[rgba(18,53,44,0.05)] hover:border-copper hover:text-copper hover:bg-[rgba(184,78,39,0.08)]"
        }`}
        aria-expanded={open}
        aria-label={`Explain ${entry.term}`}
      >
        <HelpCircle className="w-3 h-3 text-copper shrink-0" />
        <span>{label ?? entry.term.split(" (")[0]}</span>
      </button>

      {open && (
        <span
          role="dialog"
          aria-label={entry.term}
          className="animate-reveal absolute left-0 sm:left-1/2 sm:-translate-x-1/2 top-full z-50 mt-2 w-72 rounded-xl border border-[rgba(18,53,44,0.18)] bg-surface p-4 text-left text-graphite shadow-[0_14px_34px_rgba(18,53,44,0.14)]"
        >
          <span className="flex items-start justify-between gap-2 mb-1.5">
            <span className="font-display text-[13.5px] font-semibold text-pine leading-tight">
              {entry.term}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-graphite/45 hover:text-copper p-0.5 cursor-pointer"
              aria-label="Close explanation"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </span>
          <span className="block text-[12.5px] text-graphite/80 leading-snug mb-2.5">
            {entry.short}
          </span>
          {plainMode ? (
            <span className="block rounded-lg bg-[rgba(184,78,39,0.08)] border-l-3 border-copper px-2.5 py-2 text-[11.5px] text-graphite/85 leading-snug">
              <strong className="text-copper font-semibold">Everyday picture:</strong>{" "}
              {entry.analogy}
            </span>
          ) : (
            <span className="block rounded-lg bg-[rgba(18,53,44,0.06)] border-l-3 border-pine px-2.5 py-2 text-[11.5px] text-graphite/85 leading-snug">
              <strong className="text-pine font-semibold">Technical detail:</strong>{" "}
              {entry.detail}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
