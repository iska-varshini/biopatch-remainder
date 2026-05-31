import type { ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Bell, BellRing, RefreshCw, CalendarClock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CountdownRing } from "@/components/CountdownRing";
import { StatusBadge } from "@/components/StatusBadge";
import { SmartInsight } from "@/components/SmartInsight";
import { ApplyPatch } from "@/components/ApplyPatch";
import { usePatch } from "@/hooks/use-patch-tracker";
import {
  buildInsight,
  getAdjustedDueTime,
  getPatchType,
  getStatus,
  formatDate,
  formatHourLabel,
} from "@/lib/patch";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BioPatch — Today" },
      {
        name: "description",
        content:
          "Track your active antifungal patch with a live replacement countdown and adaptive smart reminders.",
      },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const {
    loaded,
    active,
    history,
    now,
    learnedDelayHours,
    notificationsEnabled,
    applyPatch,
    replacePatch,
    removePatch,
    enableNotifications,
  } = usePatch();

  if (!loaded) {
    return <div className="flex min-h-[60vh] items-center justify-center text-muted-foreground">Loading…</div>;
  }

  const status = getStatus(active, now);
  const insight = buildInsight(history);

  return (
    <div className="px-5 pt-8">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-gradient">BioPatch Assistant</p>
          <h1 className="font-display text-2xl font-bold leading-tight">
            {active ? "Treatment in progress" : "Welcome back"}
          </h1>
        </div>
        <button
          onClick={enableNotifications}
          aria-label="Enable reminders"
          className="flex size-11 items-center justify-center rounded-2xl text-primary-foreground shadow-[var(--shadow-glow)] [background:var(--gradient-primary)]"
        >
          {notificationsEnabled ? <BellRing className="size-5" /> : <Bell className="size-5" />}
        </button>
      </header>


      {!notificationsEnabled && (
        <button
          onClick={enableNotifications}
          className="mb-5 flex w-full items-center justify-between rounded-2xl border border-primary/20 bg-primary/8 px-4 py-3 text-left"
        >
          <span className="text-sm font-medium text-primary">Turn on adaptive reminders</span>
          <ArrowRight className="size-4 text-primary" />
        </button>
      )}

      {active ? (
        <ActiveView
          active={active}
          now={now}
          status={status}
          learnedDelayHours={learnedDelayHours}
          insight={insight}
          onReplace={replacePatch}
          onRemove={removePatch}
        />
      ) : (
        <div className="space-y-6">
          <SmartInsight message={insight} />
          <ApplyPatch onApply={applyPatch} />
        </div>
      )}
    </div>
  );
}

function ActiveView({
  active,
  now,
  status,
  learnedDelayHours,
  insight,
  onReplace,
  onRemove,
}: {
  active: NonNullable<ReturnType<typeof usePatch>["active"]>;
  now: number;
  status: "active" | "expiring" | "overdue" | "none";
  learnedDelayHours: number;
  insight: string;
  onReplace: () => void;
  onRemove: () => void;
}) {
  const patch = getPatchType(active.patchTypeId);
  const adjustedDue = getAdjustedDueTime(active, learnedDelayHours);
  const ringStatus = status === "none" ? "active" : status;

  return (
    <div className="animate-float-in space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{patch.name}</p>
          <p className="font-display text-sm font-semibold text-foreground">{patch.shortName} cycle</p>
        </div>
        <StatusBadge status={status} />
      </div>

      <div className="card-glass rounded-3xl p-6 shadow-[var(--shadow-elegant)]">
        <CountdownRing targetMs={active.scheduledEnd} startMs={active.startTime} now={now} status={ringStatus} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <InfoCard
          icon={<CalendarClock className="size-4" />}
          label="Next replacement"
          value={formatDate(active.scheduledEnd)}
          gradient="var(--gradient-cool)"
        />
        <InfoCard
          icon={<RefreshCw className="size-4" />}
          label="Applied on"
          value={formatDate(active.startTime)}
          gradient="var(--gradient-warm)"
        />
      </div>


      {learnedDelayHours > 0.5 && (
        <div className="rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning-foreground">
          Reminder moved <strong>{formatHourLabel(learnedDelayHours)}</strong> earlier — adapted to your habits.
          You'll be nudged around <strong>{formatDate(adjustedDue)}</strong>.
        </div>
      )}

      <SmartInsight message={insight} />

      <div className="space-y-3">
        <Button variant="hero" size="xl" className="w-full" onClick={onReplace}>
          I Replaced My Patch
        </Button>
        <Button variant="ghost" className="w-full text-muted-foreground" onClick={onRemove}>
          Remove patch (end treatment)
        </Button>
      </div>
    </div>
  );
}

function InfoCard({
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
    <div className="card-glass rounded-2xl p-4 shadow-[var(--shadow-soft)]">
      <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <span
          className="flex size-7 items-center justify-center rounded-xl text-primary-foreground"
          style={{ background: gradient }}
        >
          {icon}
        </span>
        {label}
      </span>
      <p className="mt-2 font-display text-base font-semibold">{value}</p>
    </div>
  );
}
