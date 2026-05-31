import { getCountdown } from "@/lib/patch";
import { cn } from "@/lib/utils";

interface Props {
  targetMs: number;
  now: number;
  startMs: number;
  status: "active" | "expiring" | "overdue";
}

function Unit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="font-display text-2xl font-bold tabular-nums leading-none text-foreground">
        {String(value).padStart(2, "0")}
      </span>
      <span className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
    </div>
  );
}

export function CountdownRing({ targetMs, now, startMs, status }: Props) {
  const cd = getCountdown(targetMs, now);
  const total = targetMs - startMs;
  const elapsed = now - startMs;
  const progress = Math.max(0, Math.min(1, elapsed / total));
  const remainingFrac = 1 - progress;

  const size = 220;
  const stroke = 14;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;

  const ringColor =
    status === "overdue" ? "var(--destructive)" : status === "expiring" ? "var(--warning)" : "var(--primary)";

  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--muted)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={ringColor}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ * (status === "overdue" ? 1 : progress)}
          style={{ transition: "stroke-dashoffset 1s linear" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          {cd.overdue ? "Overdue by" : "Time remaining"}
        </span>
        <div className={cn("mt-2 flex items-end gap-2.5", cd.overdue && "text-destructive")}>
          {cd.days > 0 && <Unit value={cd.days} label="days" />}
          <Unit value={cd.hours} label="hrs" />
          <Unit value={cd.minutes} label="min" />
          {cd.days === 0 && <Unit value={cd.seconds} label="sec" />}
        </div>
        <span className="mt-3 text-[11px] text-muted-foreground">
          {Math.round(remainingFrac * 100)}% of cycle left
        </span>
      </div>
    </div>
  );
}
