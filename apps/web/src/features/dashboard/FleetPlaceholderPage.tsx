import type { ReactElement } from 'react';
import type { MachineStatus } from '@physiotwin/shared';
import { StatusBadge } from '../../components/ui/StatusBadge';

const ALL_STATUSES: MachineStatus[] = [
  'HEALTHY',
  'WARNING',
  'CRITICAL',
  'SENSOR_DRIFT',
  'MAINTENANCE',
  'OFFLINE'
];

export function FleetPlaceholderPage(): ReactElement {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Fleet Command Center</h1>
      <section className="rounded-lg border border-subtle bg-surface p-5">
        <p className="text-sm text-[var(--pt-text-secondary)]">
          Authentication, RBAC, audit logging, and dual-theme layout shell are active (Slice 1).
          Production line and machine onboarding arrives next in Slice 2.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {ALL_STATUSES.map((status) => (
            <StatusBadge key={status} status={status} />
          ))}
        </div>
      </section>
    </div>
  );
}
