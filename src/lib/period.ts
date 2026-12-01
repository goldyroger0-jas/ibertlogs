import { create } from "zustand";
import { isYmd, thisMonth } from "@/lib/ibert-model";

const KEY = "ibert-period";

type PeriodState = {
  from: string;
  to: string;
  ready: boolean;
  tick: number;
  setPeriod: (from: string, to: string) => void;
  hydrate: () => void;
  bump: () => void;
};

export const usePeriod = create<PeriodState>((set, get) => ({
  from: "",
  to: "",
  ready: false,
  tick: 0,
  setPeriod: (from, to) => {
    set({ from, to, ready: true });
    try {
      localStorage.setItem(KEY, JSON.stringify({ from, to }));
    } catch {
      /* ignore quota */
    }
  },
  hydrate: () => {
    if (get().ready) return;
    let next = thisMonth();
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { from?: string; to?: string };
        if (parsed.from && parsed.to && isYmd(parsed.from) && isYmd(parsed.to) && parsed.from <= parsed.to) {
          next = { from: parsed.from, to: parsed.to };
        }
      }
    } catch {
      /* ignore bad storage */
    }
    set({ ...next, ready: true });
  },
  bump: () => set((state) => ({ tick: state.tick + 1 })),
}));
