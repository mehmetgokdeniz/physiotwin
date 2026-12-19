import { useState, type ReactElement } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  MachineDto,
  MachineModelType,
  PaginatedResponse,
  ProductionLineDto
} from '@physiotwin/shared';
import { apiRequest } from '../../api/client';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useI18n } from '../../i18n/useI18n';

export function MachinesAdminPage(): ReactElement {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [lineCode, setLineCode] = useState('');
  const [lineName, setLineName] = useState('');
  const [machineCode, setMachineCode] = useState('');
  const [machineName, setMachineName] = useState('');
  const [mqttKey, setMqttKey] = useState('');
  const [selectedLineId, setSelectedLineId] = useState('');
  const [modelType, setModelType] = useState<MachineModelType>('ELECTRIC_MOTOR');
  const [feedback, setFeedback] = useState<string | null>(null);

  const linesQuery = useQuery({
    queryKey: ['production-lines'],
    queryFn: () => apiRequest<PaginatedResponse<ProductionLineDto>>('/production-lines?limit=50')
  });

  const machinesQuery = useQuery({
    queryKey: ['machines-admin'],
    queryFn: () => apiRequest<PaginatedResponse<MachineDto>>('/machines?limit=50')
  });

  const createLine = useMutation({
    mutationFn: () =>
      apiRequest<ProductionLineDto>('/production-lines', {
        method: 'POST',
        body: JSON.stringify({ code: lineCode.toUpperCase(), name: lineName })
      }),
    onSuccess: () => {
      setLineCode('');
      setLineName('');
      setFeedback(t.admin.lineCreated);
      void qc.invalidateQueries({ queryKey: ['production-lines'] });
    },
    onError: (err: Error) => setFeedback(err.message)
  });

  const createMachine = useMutation({
    mutationFn: () =>
      apiRequest('/machines', {
        method: 'POST',
        body: JSON.stringify({
          productionLineId: selectedLineId || linesQuery.data?.items[0]?.id,
          code: machineCode.toUpperCase(),
          name: machineName,
          modelType,
          manufacturerModel: 'DEFAULT-MODEL',
          mqttTopicKey: mqttKey,
          physicalParams: {
            thermalCapacityJPerK: 100,
            heatTransferHaWPerK: 2,
            ambientTempC: 25,
            ratedRpm: 1800
          },
          downtimeCostCents: '500000',
          sparePartCostCents: '100000',
          plannedLaborCostCents: '20000',
          components: [{ name: 'Stator', meshNodeName: 'stator', componentType: 'stator' }]
        })
      }),
    onSuccess: () => {
      setMachineCode('');
      setMachineName('');
      setMqttKey('');
      setFeedback(t.admin.machineCreated);
      void qc.invalidateQueries({ queryKey: ['machines-admin'] });
      void qc.invalidateQueries({ queryKey: ['machines'] });
    },
    onError: (err: Error) => setFeedback(err.message)
  });

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{t.admin.machinesTitle}</h1>
      {feedback !== null && (
        <p className="rounded border border-subtle bg-surface px-3 py-2 text-xs">{feedback}</p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-subtle bg-surface p-4">
          <h2 className="mb-3 text-sm font-semibold">{t.admin.newLine}</h2>
          <div className="space-y-2.5">
            <input
              value={lineCode}
              onChange={(e) => setLineCode(e.target.value)}
              placeholder={t.admin.lineCodePlaceholder}
              className="w-full rounded-md border border-subtle bg-elevated px-3 py-1.5 text-xs"
            />
            <input
              value={lineName}
              onChange={(e) => setLineName(e.target.value)}
              placeholder={t.admin.lineNamePlaceholder}
              className="w-full rounded-md border border-subtle bg-elevated px-3 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={() => createLine.mutate()}
              disabled={createLine.isPending}
              className="rounded-md bg-brand px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-hover"
            >
              {t.admin.createLine}
            </button>
          </div>
        </section>

        <section className="rounded-lg border border-subtle bg-surface p-4">
          <h2 className="mb-3 text-sm font-semibold">{t.admin.registerMachine}</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            <select
              value={selectedLineId || linesQuery.data?.items[0]?.id || ''}
              onChange={(e) => setSelectedLineId(e.target.value)}
              className="rounded-md border border-subtle bg-elevated px-2 py-1.5 text-xs"
            >
              {linesQuery.data?.items.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.code} — {l.name}
                </option>
              ))}
            </select>
            <select
              value={modelType}
              onChange={(e) => setModelType(e.target.value as MachineModelType)}
              className="rounded-md border border-subtle bg-elevated px-2 py-1.5 text-xs"
            >
              <option value="ELECTRIC_MOTOR">ELECTRIC_MOTOR</option>
              <option value="BEARING_ASSEMBLY">BEARING_ASSEMBLY</option>
              <option value="TURBOFAN_ENGINE">TURBOFAN_ENGINE</option>
              <option value="CENTRIFUGAL_PUMP">CENTRIFUGAL_PUMP</option>
            </select>
            <input
              value={machineCode}
              onChange={(e) => setMachineCode(e.target.value)}
              placeholder={t.admin.machineCodePlaceholder}
              className="rounded-md border border-subtle bg-elevated px-3 py-1.5 text-xs"
            />
            <input
              value={machineName}
              onChange={(e) => setMachineName(e.target.value)}
              placeholder={t.admin.machineNamePlaceholder}
              className="rounded-md border border-subtle bg-elevated px-3 py-1.5 text-xs"
            />
            <input
              value={mqttKey}
              onChange={(e) => setMqttKey(e.target.value)}
              placeholder="mqttTopicKey"
              className="rounded-md border border-subtle bg-elevated px-3 py-1.5 text-xs sm:col-span-2"
            />
            <button
              type="button"
              onClick={() => createMachine.mutate()}
              disabled={createMachine.isPending}
              className="rounded-md bg-brand px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-hover sm:col-span-2"
            >
              {t.admin.registerMachine}
            </button>
          </div>
        </section>
      </div>

      <section className="overflow-x-auto rounded-lg border border-subtle bg-surface">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-subtle text-[var(--pt-text-secondary)]">
            <tr>
              <th className="px-3 py-2">{t.common.code}</th>
              <th className="px-3 py-2">{t.common.name}</th>
              <th className="px-3 py-2">{t.common.type}</th>
              <th className="px-3 py-2">{t.admin.mqttKey}</th>
              <th className="px-3 py-2">{t.common.status}</th>
            </tr>
          </thead>
          <tbody>
            {machinesQuery.data?.items.map((m) => (
              <tr key={m.id} className="h-9 border-b border-subtle last:border-b-0">
                <td className="px-3 tabular-mono font-medium">{m.code}</td>
                <td className="px-3">{m.name}</td>
                <td className="px-3 tabular-mono">{m.modelType}</td>
                <td className="px-3 tabular-mono">{m.mqttTopicKey}</td>
                <td className="px-3">
                  <StatusBadge status={m.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
