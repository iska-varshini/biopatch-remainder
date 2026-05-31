import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PATCH_TYPES, type PatchTypeId } from "@/lib/patch";
import { cn } from "@/lib/utils";

export function ApplyPatch({ onApply }: { onApply: (id: PatchTypeId) => void }) {
  const [selected, setSelected] = useState<PatchTypeId>("30d");

  return (
    <div className="animate-float-in space-y-5">
      <div className="text-center">
        <h2 className="font-display text-xl font-bold">Start a new treatment cycle</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Select your patch type, then confirm when it's on your skin.
        </p>
      </div>

      <div className="space-y-3">
        {PATCH_TYPES.map((p) => {
          const active = selected === p.id;
          return (
            <button
              key={p.id}
              onClick={() => setSelected(p.id)}
              className={cn(
                "flex w-full items-center justify-between rounded-2xl border p-4 text-left transition-all",
                active
                  ? "border-primary bg-primary/8 shadow-[var(--shadow-soft)]"
                  : "border-border bg-card hover:border-primary/40",
              )}
            >
              <div>
                <p className="font-semibold">{p.name}</p>
                <p className="text-sm text-muted-foreground">{p.description}</p>
              </div>
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full border-2 transition-colors",
                  active ? "border-primary bg-primary text-primary-foreground" : "border-border",
                )}
              >
                {active && <Check className="size-3.5" />}
              </span>
            </button>
          );
        })}
      </div>

      <Button variant="hero" size="xl" className="w-full" onClick={() => onApply(selected)}>
        Patch Applied
      </Button>
    </div>
  );
}
