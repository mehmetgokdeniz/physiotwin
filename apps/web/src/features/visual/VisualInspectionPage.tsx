import { useState, type ReactElement } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PaginatedResponse, VisualInspectionDto } from '@physiotwin/shared';
import { apiRequest } from '../../api/client';
import { HeatmapComparisonViewer } from '../../components/visual/HeatmapComparisonViewer';
import { useI18n } from '../../i18n/useI18n';
import { useAuthStore } from '../../stores/auth.store';

const API_BASE_URL: string =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:3000/api/v1';

export function VisualInspectionPage(): ReactElement {
  const { t } = useI18n();
  const { id } = useParams<{ id: string }>();
  const token = useAuthStore((s) => s.accessToken);
  const qc = useQueryClient();
  const [selected, setSelected] = useState<VisualInspectionDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  const historyQuery = useQuery({
    queryKey: ['visual-inspections', id],
    queryFn: () =>
      apiRequest<PaginatedResponse<VisualInspectionDto>>(
        `/machines/${id}/visual-inspections?limit=12`
      ),
    enabled: Boolean(id)
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File): Promise<VisualInspectionDto> => {
      const formData = new FormData();
      formData.append('image', file);
      const res = await fetch(`${API_BASE_URL}/machines/${id}/visual-inspections`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'X-Requested-With': 'PhysioTwin',
          ...(token !== null ? { Authorization: `Bearer ${token}` } : {})
        },
        body: formData
      });
      if (!res.ok) {
        throw new Error(`Upload failed (${res.status})`);
      }
      return (await res.json()) as VisualInspectionDto;
    },
    onSuccess: (created) => {
      setError(null);
      setSelected(created);
      void qc.invalidateQueries({ queryKey: ['visual-inspections', id] });
    },
    onError: (err: Error) => setError(err.message)
  });

  const active = selected ?? historyQuery.data?.items[0] ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">{t.visual.title}</h1>
        <label className="cursor-pointer rounded-md bg-brand px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-hover">
          {uploadMutation.isPending ? t.visual.inspecting : t.visual.upload}
          <input
            type="file"
            accept="image/png,image/jpeg"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file !== undefined) uploadMutation.mutate(file);
            }}
          />
        </label>
      </div>

      {error !== null && (
        <p className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-500">
          {error}
        </p>
      )}

      <HeatmapComparisonViewer
        heatmapUrl={active?.heatmapUrl ?? null}
        score={active?.visualAnomalyScore ?? 0}
        isAnomaly={active?.isAnomaly ?? false}
      />

      <section className="rounded-lg border border-subtle bg-surface p-4">
        <h2 className="mb-3 text-sm font-semibold">{t.visual.historyTitle}</h2>
        {(historyQuery.data?.items.length ?? 0) === 0 ? (
          <p className="text-xs text-[var(--pt-text-secondary)]">{t.visual.emptyHistory}</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {historyQuery.data?.items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(item)}
                className="rounded-md border border-subtle bg-elevated p-2 text-left text-xs hover:border-strong"
              >
                <p className="tabular-mono font-semibold">
                  {item.visualAnomalyScore.toFixed(2)} ·{' '}
                  {item.isAnomaly ? t.visual.anomaly : t.visual.healthy}
                </p>
                <p className="mt-0.5 truncate text-[10px] text-[var(--pt-text-secondary)] tabular-mono">
                  {item.capturedAt}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
