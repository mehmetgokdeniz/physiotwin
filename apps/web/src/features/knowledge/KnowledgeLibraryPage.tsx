import type { ReactElement } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { KnowledgeDocumentDto, PaginatedResponse } from '@physiotwin/shared';
import { apiRequest } from '../../api/client';
import { useI18n } from '../../i18n/useI18n';

export function KnowledgeLibraryPage(): ReactElement {
  const { t } = useI18n();
  const query = useQuery({
    queryKey: ['knowledge-documents'],
    queryFn: () => apiRequest<PaginatedResponse<KnowledgeDocumentDto>>('/documents?limit=50')
  });

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{t.knowledge.title}</h1>
      <p className="text-xs text-[var(--pt-text-secondary)]">{t.knowledge.subtitle}</p>

      <section className="overflow-x-auto rounded-lg border border-subtle bg-surface">
        {query.isLoading ? (
          <p className="p-4 text-xs text-[var(--pt-text-secondary)]">{t.knowledge.loading}</p>
        ) : query.isError ? (
          <p className="p-4 text-xs text-red-500">{t.knowledge.loadError}</p>
        ) : (query.data?.items.length ?? 0) === 0 ? (
          <p className="p-6 text-center text-xs text-[var(--pt-text-secondary)]">
            {t.knowledge.empty}
          </p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-subtle text-[var(--pt-text-secondary)]">
              <tr>
                <th className="px-3 py-2">{t.common.title}</th>
                <th className="px-3 py-2">{t.knowledge.machineModel}</th>
                <th className="px-3 py-2">{t.knowledge.nodes}</th>
                <th className="px-3 py-2">{t.common.status}</th>
              </tr>
            </thead>
            <tbody>
              {query.data?.items.map((d) => (
                <tr key={d.id} className="h-9 border-b border-subtle last:border-b-0">
                  <td className="px-3 font-medium">{d.title}</td>
                  <td className="px-3 tabular-mono">{d.machineModel}</td>
                  <td className="px-3 tabular-mono">{d.nodeCount}</td>
                  <td className="px-3 tabular-mono">{d.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
