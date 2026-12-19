import { useState, type ReactElement } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AlertDto, AlertSeverity, PaginatedResponse } from '@physiotwin/shared';
import { apiRequest } from '../../api/client';
import { useI18n } from '../../i18n/useI18n';

const SEVERITIES: Array<AlertSeverity | 'ALL'> = ['ALL', 'CRITICAL', 'WARNING', 'INFO'];

export function AlertsPage(): ReactElement {
  const { t } = useI18n();
  const [severity, setSeverity] = useState<AlertSeverity | 'ALL'>('ALL');
  const qc = useQueryClient();

  const params = new URLSearchParams({ limit: '50' });
  if (severity !== 'ALL') params.set('severity', severity);

  const query = useQuery({
    queryKey: ['alerts', severity],
    queryFn: () => apiRequest<PaginatedResponse<AlertDto>>(`/alerts?${params.toString()}`)
  });

  const ackMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/alerts/${id}/acknowledge`, { method: 'PATCH', body: JSON.stringify({}) }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['alerts'] })
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">{t.alerts.title}</h1>
        <div className="flex gap-1.5">
          {SEVERITIES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSeverity(s)}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-medium tabular-mono ${
                severity === s ? 'border-brand bg-brand-soft text-brand' : 'border-subtle bg-surface'
              }`}
            >
              {s === 'ALL' ? t.common.all : t.severity[s]}
            </button>
          ))}
        </div>
      </div>

      <section className="overflow-x-auto rounded-lg border border-subtle bg-surface">
        {query.isLoading ? (
          <p className="p-4 text-xs text-[var(--pt-text-secondary)]">{t.alerts.loading}</p>
        ) : query.isError ? (
          <p className="p-4 text-xs text-red-500">{t.alerts.loadError}</p>
        ) : (query.data?.items.length ?? 0) === 0 ? (
          <p className="p-6 text-center text-xs text-[var(--pt-text-secondary)]">{t.alerts.empty}</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-subtle text-[var(--pt-text-secondary)]">
              <tr>
                <th className="px-3 py-2">{t.common.utcTime}</th>
                <th className="px-3 py-2">{t.common.severity}</th>
                <th className="px-3 py-2">{t.common.type}</th>
                <th className="px-3 py-2">{t.alerts.message}</th>
                <th className="px-3 py-2">{t.common.action}</th>
              </tr>
            </thead>
            <tbody>
              {query.data?.items.map((a) => (
                <tr key={a.id} className="h-10 border-b border-subtle last:border-b-0">
                  <td className="px-3 tabular-mono">{a.createdAt}</td>
                  <td className="px-3 tabular-mono font-medium">{t.severity[a.severity]}</td>
                  <td className="px-3 tabular-mono">{a.alertType}</td>
                  <td className="px-3">{a.message}</td>
                  <td className="px-3">
                    {a.acknowledgedAt === null ? (
                      <button
                        type="button"
                        onClick={() => ackMutation.mutate(a.id)}
                        className="rounded border border-subtle px-2 py-0.5 hover:border-strong"
                      >
                        {t.alerts.acknowledge}
                      </button>
                    ) : (
                      <span className="text-[var(--pt-text-muted)]">{t.alerts.acked}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
