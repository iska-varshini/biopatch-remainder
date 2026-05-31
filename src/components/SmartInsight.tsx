import { Sparkles } from "lucide-react";

export function SmartInsight({ message, dense = false }: { message: string; dense?: boolean }) {
  return (
    <div
      className="relative overflow-hidden rounded-3xl border border-primary/20 p-5"
      style={{ background: "var(--gradient-surface)", boxShadow: "var(--shadow-soft)" }}
    >
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-primary/12 text-primary">
          <Sparkles className="size-5" />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Smart Insight
          </p>
          <p className={dense ? "mt-1 text-sm leading-relaxed text-foreground" : "mt-1.5 text-sm leading-relaxed text-foreground"}>
            {message}
          </p>
        </div>
      </div>
    </div>
  );
}
