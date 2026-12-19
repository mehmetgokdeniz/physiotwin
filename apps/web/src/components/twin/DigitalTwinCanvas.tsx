import type { ReactElement } from 'react';
import { Canvas } from '@react-three/fiber';
import { Grid } from '@react-three/drei';
import type { MachineStatus } from '@physiotwin/shared';
import { useI18n } from '../../i18n/useI18n';
import { useThemeStore } from '../../stores/theme.store';
import { useTwinStore } from '../../stores/twin.store';
import { CameraRig } from './CameraRig';
import { MotorAssembly } from './MotorAssembly';
import { findHighestRiskComponent, isInternalTwinPart } from './twin-focus';

export interface DigitalTwinCanvasProps {
  machineStatus: MachineStatus;
  componentRisk: Record<string, number>;
  latencyMs: number | null;
}

export function DigitalTwinCanvas({
  machineStatus,
  componentRisk,
  latencyMs
}: DigitalTwinCanvasProps): ReactElement {
  const { t } = useI18n();
  const theme = useThemeStore((s) => s.theme);
  const selected = useTwinStore((s) => s.selectedMeshNode);
  const focusNode = useTwinStore((s) => s.focusNode);
  const exploded = useTwinStore((s) => s.explodedView);
  const xRay = useTwinStore((s) => s.xRayMode);
  const resetTick = useTwinStore((s) => s.cameraResetTick);
  const focusComponent = useTwinStore((s) => s.focusComponent);
  const clearFocusGoal = useTwinStore((s) => s.clearFocusGoal);
  const toggleExplodedView = useTwinStore((s) => s.toggleExplodedView);
  const toggleXRayMode = useTwinStore((s) => s.toggleXRayMode);
  const requestCameraReset = useTwinStore((s) => s.requestCameraReset);

  const highestRisk = findHighestRiskComponent(componentRisk);
  const activeNode = selected ?? highestRisk?.node ?? null;
  const activeRisk = activeNode !== null ? componentRisk[activeNode] : undefined;

  const handleFocusFaulty = (): void => {
    const target = highestRisk?.node ?? 'drive_end_bearing';
    focusComponent(target, isInternalTwinPart(target) || target === 'stator');
  };

  const handleSelectPart = (node: string): void => {
    focusComponent(node, isInternalTwinPart(node));
  };

  return (
    <div className="relative h-[540px] w-full overflow-hidden rounded-lg border border-subtle bg-surface">
      <Canvas shadows camera={{ position: [3.3, 2.0, 3.6], fov: 42 }}>
        <color attach="background" args={[theme === 'dark' ? '#0B0F17' : '#EEF2F7']} />
        <ambientLight intensity={0.75} />
        <directionalLight position={[5, 8, 5]} intensity={1.3} castShadow />
        <pointLight position={[-3, 2.5, -2]} intensity={0.65} color="#93C5FD" />

        <MotorAssembly
          machineStatus={machineStatus}
          componentRisk={componentRisk}
          selected={selected}
          exploded={exploded}
          xRay={xRay}
          onSelect={handleSelectPart}
        />

        <Grid infiniteGrid fadeDistance={14} cellColor={theme === 'dark' ? '#1A2234' : '#CBD5E1'} />
        <CameraRig
          focusNode={focusNode}
          exploded={exploded}
          resetTick={resetTick}
          onUserInteract={clearFocusGoal}
        />
      </Canvas>

      <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-2">
        <span className="rounded-md border border-subtle bg-surface/90 px-2.5 py-1 text-[11px] font-medium tabular-mono backdrop-blur">
          {t.twin.clickHint}
        </span>
        {activeNode !== null && typeof activeRisk === 'number' && (
          <span className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-400 tabular-mono backdrop-blur">
            {activeNode} · {t.twin.riskScore}: {(activeRisk * 100).toFixed(0)}%
          </span>
        )}
      </div>

      <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5 rounded-md border border-subtle bg-surface/90 px-2.5 py-1.5 text-[10px] tabular-mono backdrop-blur">
        <span className="text-status-healthy">● {t.status.HEALTHY}</span>
        <span className="text-status-warning">● {t.status.WARNING}</span>
        <span className="text-status-critical">● {t.status.CRITICAL}</span>
        <span className="text-status-drift">◌ {t.twin.sensorDriftLegend}</span>
      </div>

      <div className="absolute bottom-3 right-3 flex flex-wrap items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={handleFocusFaulty}
          className="rounded-md bg-brand px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-brand-hover"
        >
          {t.twin.focusFaulty}
        </button>
        <button
          type="button"
          onClick={toggleXRayMode}
          className={`rounded-md border px-2.5 py-1 text-[11px] font-medium backdrop-blur ${
            xRay
              ? 'border-brand bg-brand-soft text-brand'
              : 'border-subtle bg-surface/90 hover:border-strong'
          }`}
        >
          {xRay ? t.twin.xRayOn : t.twin.xRayOff}
        </button>
        <button
          type="button"
          onClick={toggleExplodedView}
          className={`rounded-md border px-2.5 py-1 text-[11px] font-medium backdrop-blur ${
            exploded
              ? 'border-brand bg-brand-soft text-brand'
              : 'border-subtle bg-surface/90 hover:border-strong'
          }`}
        >
          {exploded ? t.twin.assemble : t.twin.explode}
        </button>
        <button
          type="button"
          onClick={requestCameraReset}
          className="rounded-md border border-subtle bg-surface/90 px-2.5 py-1 text-[11px] font-medium hover:border-strong"
        >
          {t.twin.resetView}
        </button>
        <span className="rounded-md border border-subtle bg-surface/90 px-2 py-1 text-[11px] tabular-mono">
          {latencyMs !== null ? `WS ${latencyMs} ms` : t.twin.live}
        </span>
      </div>
    </div>
  );
}
