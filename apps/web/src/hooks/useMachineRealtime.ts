import { useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { MachineStatus, SensorReadingDto } from '@physiotwin/shared';
import { useAuthStore } from '../stores/auth.store';
import { useRealtimeStore } from '../stores/realtime.store';

const WS_URL: string =
  (import.meta.env.VITE_WS_URL as string | undefined) ?? 'http://localhost:3000';

export interface MachineRealtimeState {
  liveReadings: SensorReadingDto[];
  liveStatus: MachineStatus | null;
}

export function useMachineRealtime(machineId: string | undefined): MachineRealtimeState {
  const token = useAuthStore((s) => s.accessToken);
  const setConnectionState = useRealtimeStore((s) => s.setConnectionState);
  const [liveReadings, setLiveReadings] = useState<SensorReadingDto[]>([]);
  const [liveStatus, setLiveStatus] = useState<MachineStatus | null>(null);

  useEffect(() => {
    if (!machineId || token === null) {
      return;
    }

    const socket: Socket = io(`${WS_URL}/realtime`, {
      auth: { token },
      transports: ['websocket']
    });

    socket.on('connect', () => {
      setConnectionState(true, 0);
      socket.emit('subscribe:machine', { machineId });
    });

    socket.on('disconnect', () => {
      setConnectionState(false, null);
    });

    socket.on('telemetry:update', (reading: SensorReadingDto) => {
      const latency = Math.max(0, Date.now() - new Date(reading.time).getTime());
      setConnectionState(true, Math.min(latency, 9999));
      setLiveReadings((prev) => [...prev.slice(-299), reading]);
    });

    socket.on('machine:status', (payload: { machineId: string; status: MachineStatus }) => {
      if (payload.machineId === machineId) {
        setLiveStatus(payload.status);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [machineId, token, setConnectionState]);

  return { liveReadings, liveStatus };
}
