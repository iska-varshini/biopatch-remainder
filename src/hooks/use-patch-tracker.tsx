import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  EMPTY_STATE,
  STORAGE_KEY,
  getPatchType,
  getAdjustedDueTime,
  getLearnedDelayHours,
  REMINDER_OFFSETS,
  HOUR_MS,
  type ActiveCycle,
  type HistoryCycle,
  type PatchState,
  type PatchTypeId,
} from "@/lib/patch";

interface PatchContextValue extends PatchState {
  loaded: boolean;
  now: number;
  learnedDelayHours: number;
  applyPatch: (patchTypeId: PatchTypeId) => void;
  replacePatch: () => void;
  removePatch: () => void;
  enableNotifications: () => Promise<void>;
  resetAll: () => void;
}

const PatchContext = createContext<PatchContextValue | null>(null);

function loadState(): PatchState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as PatchState;
    return { ...EMPTY_STATE, ...parsed };
  } catch {
    return EMPTY_STATE;
  }
}

function fireNotification(title: string, body: string) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission === "granted") {
    try {
      new Notification(title, { body, icon: "/biopatch-icon.png" });
    } catch {
      /* ignore */
    }
  }
}

export function PatchProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PatchState>(EMPTY_STATE);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const stateRef = useRef(state);
  stateRef.current = state;

  // Hydrate from storage on the client only.
  useEffect(() => {
    setState(loadState());
    setLoaded(true);
  }, []);

  // Persist whenever state changes (after load).
  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state, loaded]);

  // Live ticking clock.
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const learnedDelayHours = useMemo(
    () => getLearnedDelayHours(state.history),
    [state.history],
  );

  // Reminder scheduler: fires adaptive notifications when thresholds are crossed.
  useEffect(() => {
    if (!loaded || !state.active || !state.notificationsEnabled) return;
    const active = state.active;
    const due = getAdjustedDueTime(active, learnedDelayHours);
    const fired = new Set(active.firedReminders);
    const patch = getPatchType(active.patchTypeId);

    for (const offset of REMINDER_OFFSETS) {
      const triggerAt = due - offset;
      if (now >= triggerAt && !fired.has(offset)) {
        const label =
          offset === 0
            ? `Your ${patch.shortName} patch is due for replacement now.`
            : `Replace your ${patch.shortName} patch in about ${Math.round(offset / HOUR_MS)} hours.`;
        fireNotification("BioPatch Reminder", label);
        setState((prev) => {
          if (!prev.active || prev.active.id !== active.id) return prev;
          return {
            ...prev,
            active: {
              ...prev.active,
              firedReminders: [...prev.active.firedReminders, offset],
            },
          };
        });
      }
    }
  }, [now, loaded, state.active, state.notificationsEnabled, learnedDelayHours]);

  const applyPatch = useCallback((patchTypeId: PatchTypeId) => {
    const patch = getPatchType(patchTypeId);
    const start = Date.now();
    const active: ActiveCycle = {
      id: `${start}`,
      patchTypeId,
      startTime: start,
      scheduledEnd: start + patch.durationHours * HOUR_MS,
      firedReminders: [],
    };
    setState((prev) => ({ ...prev, active }));
  }, []);

  const closeCurrentCycle = useCallback((): HistoryCycle | null => {
    const active = stateRef.current.active;
    if (!active) return null;
    const actualEnd = Date.now();
    return {
      id: active.id,
      patchTypeId: active.patchTypeId,
      startTime: active.startTime,
      scheduledEnd: active.scheduledEnd,
      actualEnd,
      delayHours: (actualEnd - active.scheduledEnd) / HOUR_MS,
    };
  }, []);

  const replacePatch = useCallback(() => {
    setState((prev) => {
      if (!prev.active) return prev;
      const actualEnd = Date.now();
      const closed: HistoryCycle = {
        id: prev.active.id,
        patchTypeId: prev.active.patchTypeId,
        startTime: prev.active.startTime,
        scheduledEnd: prev.active.scheduledEnd,
        actualEnd,
        delayHours: (actualEnd - prev.active.scheduledEnd) / HOUR_MS,
      };
      const patch = getPatchType(prev.active.patchTypeId);
      const next: ActiveCycle = {
        id: `${actualEnd}`,
        patchTypeId: prev.active.patchTypeId,
        startTime: actualEnd,
        scheduledEnd: actualEnd + patch.durationHours * HOUR_MS,
        firedReminders: [],
      };
      return { ...prev, active: next, history: [...prev.history, closed] };
    });
  }, []);

  const removePatch = useCallback(() => {
    setState((prev) => {
      if (!prev.active) return prev;
      const actualEnd = Date.now();
      const closed: HistoryCycle = {
        id: prev.active.id,
        patchTypeId: prev.active.patchTypeId,
        startTime: prev.active.startTime,
        scheduledEnd: prev.active.scheduledEnd,
        actualEnd,
        delayHours: (actualEnd - prev.active.scheduledEnd) / HOUR_MS,
      };
      return { ...prev, active: null, history: [...prev.history, closed] };
    });
  }, []);

  const enableNotifications = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    let granted = Notification.permission === "granted";
    if (Notification.permission === "default") {
      const result = await Notification.requestPermission();
      granted = result === "granted";
    }
    setState((prev) => ({ ...prev, notificationsEnabled: granted }));
    if (granted) {
      fireNotification("BioPatch Reminders On", "I'll alert you before each patch replacement.");
    }
  }, []);

  const resetAll = useCallback(() => setState(EMPTY_STATE), []);

  const value = useMemo<PatchContextValue>(
    () => ({
      ...state,
      loaded,
      now,
      learnedDelayHours,
      applyPatch,
      replacePatch,
      removePatch,
      enableNotifications,
      resetAll,
    }),
    [state, loaded, now, learnedDelayHours, applyPatch, replacePatch, removePatch, enableNotifications, resetAll],
  );

  return <PatchContext.Provider value={value}>{children}</PatchContext.Provider>;
}

export function usePatch() {
  const ctx = useContext(PatchContext);
  if (!ctx) throw new Error("usePatch must be used within PatchProvider");
  return ctx;
}
