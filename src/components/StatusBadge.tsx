import { cn } from "@/lib/utils";
import type { PatchStatus } from "@/lib/patch";

const CONFIG: Record<PatchStatus, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-success/15 text-success border-success/30" },
  expiring: { label: "Expiring Soon", className: "bg-warning/20 text-warning-foreground border-warning/40" },
  overdue: { label: "Overdue", className: "bg-destructive/15 text-destructive border-destructive/30" },
  none: { label: "No Active Patch", className: "bg-muted text-muted-foreground border-border" },
};

export function StatusBadge({ status }: { status: PatchStatus }) {
  const cfg = CONFIG[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
        cfg.className,
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full bg-current",
          status === "active" && "pulse-ring",
        )}
      />
      {cfg.label}
    </span>
  );
}
