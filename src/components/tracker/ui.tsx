import type { ReactNode } from "react";
import { BookOpen, Languages, PenLine, RotateCcw, Sun, X } from "lucide-react";
import type { HabitIcon, Hue, Lang, Priority, TaskKind } from "@/lib/tracker/types";
import { tx } from "@/lib/tracker/logic";

export const fieldClass =
  "w-full rounded-2xl border border-line bg-canvas px-3 py-3 text-sm text-ink outline-none focus:border-primary";

export const hueChip: Record<Hue, string> = {
  iris: "bg-primary-soft text-primary",
  mint: "bg-mint-soft text-mint",
  amber: "bg-amber-soft text-amber",
  coral: "bg-coral-soft text-coral",
  sky: "bg-sky-soft text-sky",
};

export const hueBar: Record<Hue, string> = {
  iris: "bg-primary",
  mint: "bg-mint",
  amber: "bg-amber",
  coral: "bg-coral",
  sky: "bg-sky",
};

export function habitIcon(icon: HabitIcon) {
  if (icon === "book") return BookOpen;
  if (icon === "refresh") return RotateCcw;
  if (icon === "sun") return Sun;
  if (icon === "languages") return Languages;
  return PenLine;
}

export function kindLabel(kind: TaskKind, lang: Lang) {
  const map = {
    assignment: tx(lang, "অ্যাসাইনমেন্ট", "Assignment"),
    chapter: tx(lang, "অধ্যায়", "Chapter"),
    oral: tx(lang, "মৌখিক", "Oral"),
    written: tx(lang, "লিখিত", "Written"),
    revision: tx(lang, "রিভিশন", "Revision"),
  };
  return map[kind];
}

export function priorityLabel(priority: Priority, lang: Lang) {
  if (priority === "high") return tx(lang, "জরুরি", "High");
  if (priority === "med") return tx(lang, "মাঝারি", "Medium");
  return tx(lang, "কম", "Low");
}

export function priorityTone(priority: Priority) {
  if (priority === "high") return "bg-coral-soft text-coral";
  if (priority === "med") return "bg-amber-soft text-amber";
  return "bg-mint-soft text-mint";
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl border border-line bg-card p-4 shadow-card ${className}`}>{children}</section>;
}

export function ScreenHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="safe-top flex shrink-0 items-center justify-between gap-3 bg-primary px-4 pb-5 text-on-primary">
      <h1 className="text-lg font-bold tracking-tight">{title}</h1>
      <div className="flex items-center">{children}</div>
    </header>
  );
}

export function IconBtn({
  label,
  onClick,
  children,
  tone = "on-primary",
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  tone?: "on-primary" | "ink";
}) {
  const color = tone === "ink" ? "text-muted active:bg-canvas" : "text-on-primary active:bg-primary-deep";
  return (
    <button type="button" aria-label={label} onClick={onClick} className={`grid h-11 w-11 place-items-center rounded-full ${color}`}>
      {children}
    </button>
  );
}

export function Btn({
  children,
  onClick,
  tone = "primary",
  type = "button",
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  tone?: "primary" | "soft" | "ghost" | "danger";
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  const tones = {
    primary: "bg-primary text-on-primary",
    soft: "bg-primary-soft text-primary",
    ghost: "border border-line bg-canvas text-ink",
    danger: "bg-coral-soft text-coral",
  };
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold disabled:opacity-40 ${tones[tone]}`}
    >
      {children}
    </button>
  );
}

export function Ring({ value, label, tone = "primary", size = "md" }: { value: number; label: string; tone?: "primary" | "mint"; size?: "md" | "lg" }) {
  const r = 15.5;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.max(0, Math.min(100, value)) / 100);
  const stroke = tone === "mint" ? "stroke-mint" : "stroke-primary";
  const box = size === "lg" ? "h-56 w-56" : "h-24 w-24";
  const text = size === "lg" ? "text-4xl" : "text-sm";
  return (
    <div className={`relative shrink-0 ${box}`}>
      <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="18" cy="18" r={r} className="fill-none stroke-line" strokeWidth={size === "lg" ? 2.4 : 3.2} />
        <circle
          cx="18"
          cy="18"
          r={r}
          className={`fill-none ${stroke}`}
          strokeWidth={size === "lg" ? 2.4 : 3.2}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <div className={`absolute inset-0 grid place-items-center font-bold tabular-nums text-ink ${text}`}>{label}</div>
    </div>
  );
}

export function Bar({ value, tone = "bg-primary" }: { value: number; tone?: string }) {
  const width = `${Math.max(0, Math.min(100, value))}%`;
  return (
    <div className="h-2 overflow-hidden rounded-full bg-line" aria-hidden="true">
      <div className={`h-full rounded-full ${tone}`} style={{ width }} />
    </div>
  );
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label={title} className="absolute inset-0" onClick={onClose} />
      <div className="relative max-h-dvh w-full max-w-xl overflow-y-auto rounded-t-3xl bg-card p-4 pb-8 shadow-card">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-ink">{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full text-muted active:bg-canvas">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Empty({ text }: { text: string }) {
  return <p className="rounded-2xl border border-dashed border-line px-3 py-6 text-center text-sm text-muted">{text}</p>;
}
