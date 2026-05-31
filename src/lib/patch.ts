// Core domain types, constants, and pure helpers for BioPatch tracking.

export type PatchTypeId = "72h" | "7d" | "30d";

export interface PatchType {
  id: PatchTypeId;
  name: string;
  shortName: string;
  durationHours: number;
  description: string;
}

export const PATCH_TYPES: PatchType[] = [
  {
    id: "30d",
    name: "Monthly Antifungal Patch",
    shortName: "30-Day",
    durationHours: 720,
    description: "Replace every 30 days",
  },
  {
    id: "7d",
    name: "Extended Antifungal Patch",
    shortName: "7-Day",
    durationHours: 168,
    description: "Replace every 7 days",
  },
  {
    id: "72h",
    name: "Standard Antifungal Patch",
    shortName: "72-Hour",
    durationHours: 72,
    description: "Replace every 3 days",
  },
];


export function getPatchType(id: PatchTypeId): PatchType {
  return PATCH_TYPES.find((p) => p.id === id) ?? PATCH_TYPES[0];
}

export interface ActiveCycle {
  id: string;
  patchTypeId: PatchTypeId;
  startTime: number; // epoch ms
  scheduledEnd: number; // epoch ms (startTime + duration)
  firedReminders: number[]; // reminder offsets already fired (in ms-before-end)
}

export interface HistoryCycle {
  id: string;
  patchTypeId: PatchTypeId;
  startTime: number;
  scheduledEnd: number;
  actualEnd: number;
  delayHours: number; // actualEnd - scheduledEnd in hours (can be negative if early)
}

export interface PatchState {
  active: ActiveCycle | null;
  history: HistoryCycle[];
  notificationsEnabled: boolean;
}

export const EMPTY_STATE: PatchState = {
  active: null,
  history: [],
  notificationsEnabled: false,
};

export const STORAGE_KEY = "biopatch.state.v1";

export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;

// Reminder lead times in ms before the (adjusted) due time.
export const REMINDER_OFFSETS = [24 * HOUR_MS, 6 * HOUR_MS, 0];

export type PatchStatus = "active" | "expiring" | "overdue" | "none";

export function getStatus(active: ActiveCycle | null, now: number): PatchStatus {
  if (!active) return "none";
  const remaining = active.scheduledEnd - now;
  if (remaining <= 0) return "overdue";
  if (remaining <= 12 * HOUR_MS) return "expiring";
  return "active";
}

/**
 * Smart Replacement Prediction.
 * Looks at historical delays (actual vs scheduled) and learns the user's
 * habitual lateness, weighting recent cycles more heavily.
 */
export function getLearnedDelayHours(history: HistoryCycle[]): number {
  if (history.length === 0) return 0;
  // Use up to the last 8 cycles, weighted (recent = heavier).
  const recent = history.slice(-8);
  let weightedSum = 0;
  let weightTotal = 0;
  recent.forEach((cycle, i) => {
    const weight = i + 1; // older -> smaller weight
    weightedSum += cycle.delayHours * weight;
    weightTotal += weight;
  });
  const avg = weightedSum / weightTotal;
  // Clamp to a sane range so a single outlier doesn't break reminders.
  return Math.max(-24, Math.min(48, avg));
}

/** The reminder anchor adapts: if a user is habitually late we move it earlier. */
export function getAdjustedDueTime(active: ActiveCycle, learnedDelayHours: number): number {
  // If the user is late by N hours on average, nudge reminders earlier by that amount.
  const nudge = learnedDelayHours > 0.5 ? learnedDelayHours * HOUR_MS : 0;
  return active.scheduledEnd - nudge;
}

export function buildInsight(history: HistoryCycle[]): string {
  const learned = getLearnedDelayHours(history);
  if (history.length === 0) {
    return "Apply your first patch and I'll start learning your replacement habits to fine-tune reminders.";
  }
  if (history.length < 2) {
    return "I'm gathering data on your replacement timing. After a few cycles I'll adapt your reminders automatically.";
  }
  if (learned > 1) {
    const h = Math.round(learned * 10) / 10;
    return `You usually replace your patch about ${formatHourLabel(h)} late. I've moved your reminders earlier for better accuracy.`;
  }
  if (learned < -1) {
    const h = Math.round(Math.abs(learned) * 10) / 10;
    return `You tend to replace your patch about ${formatHourLabel(h)} early — great adherence! Reminders stay right on schedule.`;
  }
  return "Your replacement timing is consistent and on-schedule. No reminder adjustment needed — keep it up!";
}

export function formatHourLabel(hours: number): string {
  if (hours < 1) {
    const mins = Math.max(1, Math.round(hours * 60));
    return `${mins} min`;
  }
  const rounded = Math.round(hours * 10) / 10;
  return `${rounded} ${rounded === 1 ? "hour" : "hours"}`;
}

export interface Countdown {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  overdue: boolean;
}

export function getCountdown(targetMs: number, now: number): Countdown {
  let diff = targetMs - now;
  const overdue = diff < 0;
  diff = Math.abs(diff);
  const days = Math.floor(diff / DAY_MS);
  const hours = Math.floor((diff % DAY_MS) / HOUR_MS);
  const minutes = Math.floor((diff % HOUR_MS) / (60 * 1000));
  const seconds = Math.floor((diff % (60 * 1000)) / 1000);
  return { totalMs: targetMs - now, days, hours, minutes, seconds, overdue };
}

export function formatDate(ms: number): string {
  return new Date(ms).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(ms: number): string {
  return new Date(ms).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export interface UsageSummary {
  rangeLabel: string;
  cycles: number;
  onTime: number;
  late: number;
  avgDelayHours: number;
}

export function summarize(history: HistoryCycle[], sinceMs: number, label: string): UsageSummary {
  const inRange = history.filter((c) => c.actualEnd >= sinceMs);
  const late = inRange.filter((c) => c.delayHours > 0.5).length;
  const onTime = inRange.length - late;
  const avgDelayHours =
    inRange.length > 0
      ? inRange.reduce((s, c) => s + c.delayHours, 0) / inRange.length
      : 0;
  return { rangeLabel: label, cycles: inRange.length, onTime, late, avgDelayHours };
}
