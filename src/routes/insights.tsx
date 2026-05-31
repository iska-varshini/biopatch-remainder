import type { ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Brain, Target, TrendingUp, Bell, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SmartInsight } from "@/components/SmartInsight";
import { usePatch } from "@/hooks/use-patch-tracker";
import {
  buildInsight,
  getPatchType,
  formatHourLabel,
  HOUR_MS,
  type HistoryCycle,
} from "@/lib/patch";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/insights")({
  head: () => ({
    meta: [
      { title: "BioPatch — Smart Insights" },
      {
        name: "description",
        content:
          "See how BioPatch learns your antifungal patch replacement habits and adapts reminders for better adherence.",
      },
    ],
  }),
  component: InsightsPage,
});

function InsightsPage() {
  const { loaded, history, learnedDelayHours, notificationsEnabled, enableNotifications, resetAll } = usePatch();

  if (!loaded) {
    return <div className="flex min-h-[60vh] items-center justify-center text-muted-foreground">Loading…</div>;
  }

  const insight = buildInsight(history);
  const adherence = computeAdherence(history);
  const recent = [...history].slice(-6);
  const maxDelay = Math.max(6, ...recent.map((c) => Math.abs(c.delayHours)));

  return (
    <div className="px-5 pt-8">
      <header className="mb-6 flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl text-primary-foreground shadow-[var(--shadow-soft)] [background:var(--gradient-primary)]">
          <Brain className="size-6" />
        </span>
        <div>
          <p className="text-sm font-semibold text-gradient">BioPatch Assistant</p>
          <h1 className="font-display text-2xl font-bold leading-tight">Smart Insights</h1>
        </div>
      </header>

      <div className="mb-5">
        <SmartInsight message={insight} />
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3">
        <Metric
          icon={<Target className="size-4" />}
          label="Adherence score"
          value={`${adherence}%`}
          gradient="var(--gradient-cool)"
        />
        <Metric
          icon={<TrendingUp className="size-4" />}
          label="Learned offset"
          gradient="var(--gradient-warm)"
          value={
            Math.abs(learnedDelayHours) < 0.5
              ? "On time"
              : `${learnedDelayHours > 0 ? "+" : "−"}${formatHourLabel(Math.abs(learnedDelayHours))}`
          }
        />
      </div>


      <div className="mb-5 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
        <h2 className="font-display text-base font-semibold">Replacement timing</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Difference between scheduled and actual replacement (recent cycles).
        </p>
        {recent.length === 0 ? (
          <p className="mt-5 text-center text-sm text-muted-foreground">No data yet — complete a few cycles.</p>
        ) : (
          <div className="mt-5 space-y-3">
            {recent.map((c) => (
              <DelayBar key={c.id} cycle={c} max={maxDelay} />
            ))}
          </div>
        )}
      </div>

      <div className="mb-5 rounded-3xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
        <h2 className="font-display text-base font-semibold">How adaptive reminders work</h2>
        <ol className="mt-3 space-y-3 text-sm text-muted-foreground">
          <Step n={1} text="Each cycle, I compare your scheduled replacement time with when you actually replaced it." />
          <Step n={2} text="I learn your pattern, weighting your most recent cycles the most." />
          <Step n={3} text="If you're consistently late, I shift your 24h / 6h / due reminders earlier to compensate." />
          <Step n={4} text="The more cycles you log, the sharper your reminders become." />
        </ol>
      </div>

      {!notificationsEnabled && (
        <Button variant="hero" size="xl" className="mb-3 w-full" onClick={enableNotifications}>
          <Bell className="size-5" /> Enable adaptive reminders
        </Button>
      )}

      <Button
        variant="ghost"
        className="w-full text-muted-foreground"
        onClick={() => {
          if (confirm("Reset all patch data and history? This cannot be undone.")) resetAll();
        }}
      >
        <RotateCcw className="size-4" /> Reset all data
      </Button>
    </div>
  );
}

function Metric({
  icon,
  label,
  value,
  gradient,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  gradient: string;
}) {
  return (
    <div className="card-glass relative overflow-hidden rounded-2xl p-4 shadow-[var(--shadow-soft)]">
      <span className="absolute inset-x-0 top-0 h-1.5" style={{ background: gradient }} />
      <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <span
          className="flex size-7 items-center justify-center rounded-xl text-primary-foreground"
          style={{ background: gradient }}
        >
          {icon}
        </span>
        {label}
      </span>
      <p className="mt-2 font-display text-xl font-bold">{value}</p>
    </div>
  );
}

function Step({ n, text }: { n: number; text: string }) {
  return (
    <li className="flex gap-3">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-bold text-primary">
        {n}
      </span>
      <span>{text}</span>
    </li>
  );
}

function DelayBar({ cycle, max }: { cycle: HistoryCycle; max: number }) {
  const patch = getPatchType(cycle.patchTypeId);
  const pct = Math.min(100, (Math.abs(cycle.delayHours) / max) * 100);
  const late = cycle.delayHours > 0.5;
  const early = cycle.delayHours < -0.5;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{patch.shortName}</span>
        <span className={cn("font-semibold", late ? "text-warning-foreground" : early ? "text-success" : "text-muted-foreground")}>
          {late ? "+" : early ? "−" : ""}
          {formatHourLabel(Math.abs(cycle.delayHours))}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full transition-all", late ? "bg-warning" : early ? "bg-success" : "bg-primary")}
          style={{ width: `${Math.max(6, pct)}%` }}
        />
      </div>
    </div>
  );
}

function computeAdherence(history: HistoryCycle[]): number {
  if (history.length === 0) return 100;
  // Penalize average lateness; 0h late = 100%, 24h+ late -> floor.
  const avgLate = Math.max(
    0,
    history.reduce((s, c) => s + Math.max(0, c.delayHours), 0) / history.length,
  );
  const score = Math.round(100 - (avgLate / 24) * 60);
  return Math.max(20, Math.min(100, score));
}
