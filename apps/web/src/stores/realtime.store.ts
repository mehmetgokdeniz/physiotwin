import { create } from 'zustand';

interface RealtimeState {
  connected: boolean;
  latencyMs: number | null;
  setConnectionState: (connected: boolean, latencyMs?: number | null) => void;
}

export const useRealtimeStore = create<RealtimeState>((set) => ({
  connected: false,
  latencyMs: null,
  setConnectionState: (connected: boolean, latencyMs?: number | null): void => {
    set((prev) => ({
      connected,
      latencyMs: latencyMs !== undefined ? latencyMs : prev.latencyMs
    }));
  }
}));
