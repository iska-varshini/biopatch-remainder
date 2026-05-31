import { createFileRoute } from "@tanstack/react-router";
import { Inbox, ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { usePatch } from "@/hooks/use-patch-tracker";
import {
  getPatchType,
  summarize,
  formatDate,
  formatDateTime,
  formatHourLabel,
  DAY_MS,
  type HistoryCycle,
} from "@/lib/patch";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "BioPatch — History" },
      {
        name: "description",
        content: "Review every antifungal patch cycle with start dates, end dates, delay times, and usage summaries.",
      },
    ],
  }),
  component: HistoryPage,
});

function HistoryPage() {
  const { loaded, history, now } = usePatch();

  if (!loaded) {
    return <div className="flex min-h-[60vh] items-center justify-center text-muted-foreground">Loading…</div>;
  }

  const ordered = [...history].sort((a, b) => b.actualEnd - a.actualEnd);
  const weekly = summarize(history, now - 7 * DAY_MS, "Last 7 days");
  const monthly = summarize(history, now - 30 * DAY_MS, "Last 30 days");

  return (
    <div className="px-5 pt-8">
      <header className="mb-6">
        <p className="text-sm font-semibold text-gradient">BioPatch Assistant</p>
        <h1 className="font-display text-2xl font-bold">Treatment History</h1>
      </header>


      <div className="mb-6 grid grid-cols-2 gap-3">
        <SummaryCard summary={weekly} gradient="var(--gradient-cool)" />
        <SummaryCard summary={monthly} gradient="var(--gradient-warm)" />
      </div>


      <h2 className="mb-3 font-display text-base font-semibold">All cycles</h2>

      {ordered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-border py-14 text-center text-muted-foreground">
          <Inbox className="size-8" />
          <p className="text-sm">No completed cycles yet.<br />Replace your first patch to build your history.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {ordered.map((c) => (
            <CycleRow key={c.id} cycle={c} />
          ))}
        </div>
      )}
    </div>
  );
}

function SummaryCard({ summary, gradient }: { summary: ReturnType<typeof summarize>; gradient: string }) {
  return (
    <div className="card-glass relative overflow-hidden rounded-2xl p-4 shadow-[var(--shadow-soft)]">
      <span className="absolute inset-x-0 top-0 h-1.5" style={{ background: gradient }} />
      <p className="text-xs font-medium text-muted-foreground">{summary.rangeLabel}</p>
      <p className="mt-1 font-display text-2xl font-bold">{summary.cycles}</p>
      <p className="text-xs text-muted-foreground">cycles completed</p>
      <div className="mt-3 flex items-center gap-3 text-xs">
        <span className="font-medium text-success">{summary.onTime} on-time</span>
        <span className="font-medium text-warning-foreground">{summary.late} late</span>
      </div>
    </div>
  );
}

function CycleRow({ cycle }: { cycle: HistoryCycle }) {
  const patch = getPatchType(cycle.patchTypeId);
  const late = cycle.delayHours > 0.5;
  const early = cycle.delayHours < -0.5;

  const Icon = late ? ArrowUpRight : early ? ArrowDownRight : Minus;
  const tone = late ? "text-warning-foreground" : early ? "text-success" : "text-muted-foreground";
  const label = late
    ? `${formatHourLabel(cycle.delayHours)} late`
    : early
      ? `${formatHourLabel(Math.abs(cycle.delayHours))} early`
      : "on time";

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <p className="font-display text-sm font-semibold">{patch.shortName} patch</p>
        <span className={cn("flex items-center gap-1 text-xs font-semibold", tone)}>
          <Icon className="size-3.5" />
          {label}
        </span>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-y-1 text-xs text-muted-foreground">
        <span>Applied</span>
        <span className="text-right text-foreground">{formatDate(cycle.startTime)}</span>
        <span>Replaced</span>
        <span className="text-right text-foreground">{formatDateTime(cycle.actualEnd)}</span>
        <span>Scheduled end</span>
        <span className="text-right text-foreground">{formatDateTime(cycle.scheduledEnd)}</span>
      </div>
    </div>
  );
}
