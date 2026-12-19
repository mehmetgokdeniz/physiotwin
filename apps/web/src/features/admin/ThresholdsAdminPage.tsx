import { useState, type ReactElement } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ModelVersionDto, ThresholdProfileDto } from '@physiotwin/shared';
import { apiRequest } from '../../api/client';
import { useI18n } from '../../i18n/useI18n';

export function ThresholdsAdminPage(): ReactElement {
  const { t } = useI18n();
  const [tab, setTab] = useState<'thresholds' | 'models'>('thresholds');
  const qc = useQueryClient();

  const thresholdsQuery = useQuery({
    queryKey: ['threshold-profiles'],
    queryFn: () => apiRequest<ThresholdProfileDto[]>('/threshold-profiles')
  });

  const modelsQuery = useQuery({
    queryKey: ['models'],
    queryFn: () => apiRequest<ModelVersionDto[]>('/models'),
    enabled: tab === 'models'
  });

  const promoteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/models/${id}/activate`, { method: 'PATCH' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['models'] })
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">{t.admin.thresholdsTitle}</h1>
        <div className="flex rounded-md border border-subtle bg-surface p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setTab('thresholds')}
            className={`rounded px-3 py-1.5 ${tab === 'thresholds' ? 'bg-brand text-white' : 'text-[var(--pt-text-secondary)]'}`}
          >
            {t.admin.thresholdsTab}
          </button>
          <button
            type="button"
            onClick={() => setTab('models')}
            className={`rounded px-3 py-1.5 ${tab === 'models' ? 'bg-brand text-white' : 'text-[var(--pt-text-secondary)]'}`}
          >
            {t.admin.modelsTab}
          </button>
        </div>
      </div>

      {tab === 'thresholds' ? (
        <section className="overflow-x-auto rounded-lg border border-subtle bg-surface">
          {thresholdsQuery.isLoading ? (
            <p className="p-4 text-xs text-[var(--pt-text-secondary)]">{t.admin.loadingProfiles}</p>
          ) : thresholdsQuery.isError ? (
            <p className="p-4 text-xs text-red-500">{t.admin.profilesError}</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-subtle text-[var(--pt-text-secondary)]">
                <tr>
                  <th className="px-3 py-2">{t.knowledge.machineModel}</th>
                  <th className="px-3 py-2">RUL</th>
                  <th className="px-3 py-2">{t.twin.temp} °C</th>
                  <th className="px-3 py-2">{t.twin.vibRms} g</th>
                  <th className="px-3 py-2">{t.fleet.visual}</th>
                </tr>
              </thead>
              <tbody>
                {thresholdsQuery.data?.map((p) => (
                  <tr key={p.id} className="h-9 border-b border-subtle last:border-b-0 tabular-mono">
                    <td className="px-3 font-medium">{p.modelType}</td>
                    <td className="px-3">{p.warningRul} / {p.criticalRul}</td>
                    <td className="px-3">{p.warningTempC} / {p.criticalTempC}</td>
                    <td className="px-3">{p.warningVibRmsG} / {p.criticalVibRmsG}</td>
                    <td className="px-3">{p.warningVisualScore.toFixed(2)} / {p.criticalVisualScore.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ) : (
        <section className="overflow-x-auto rounded-lg border border-subtle bg-surface">
          {modelsQuery.isLoading ? (
            <p className="p-4 text-xs text-[var(--pt-text-secondary)]">{t.admin.loadingModels}</p>
          ) : (modelsQuery.data?.length ?? 0) === 0 ? (
            <p className="p-6 text-center text-xs text-[var(--pt-text-secondary)]">
              {t.admin.noModels}
            </p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-subtle text-[var(--pt-text-secondary)]">
                <tr>
                  <th className="px-3 py-2">{t.admin.family}</th>
                  <th className="px-3 py-2">{t.admin.version}</th>
                  <th className="px-3 py-2">{t.admin.dataset}</th>
                  <th className="px-3 py-2">{t.common.state}</th>
                  <th className="px-3 py-2">{t.common.action}</th>
                </tr>
              </thead>
              <tbody>
                {modelsQuery.data?.map((m) => (
                  <tr key={m.id} className="h-9 border-b border-subtle last:border-b-0 tabular-mono">
                    <td className="px-3 font-medium">{m.modelFamily}</td>
                    <td className="px-3">{m.versionTag}</td>
                    <td className="px-3">{m.datasetSource}</td>
                    <td className="px-3">{m.isActive ? t.admin.active : t.admin.inactive}</td>
                    <td className="px-3">
                      {!m.isActive && (
                        <button
                          type="button"
                          onClick={() => promoteMutation.mutate(m.id)}
                          className="rounded border border-subtle px-2 py-0.5 hover:border-strong"
                        >
                          {t.admin.promote}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </div>
  );
}
