import { useState, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { PaginatedResponse, TicketDto, TicketStatus } from '@physiotwin/shared';
import { apiRequest } from '../../api/client';
import { useI18n } from '../../i18n/useI18n';

const STATUS_TABS: Array<TicketStatus | 'ALL'> = [
  'ALL',
  'OPEN',
  'IN_PROGRESS',
  'IN_REVIEW',
  'CLOSED',
  'CANCELLED'
];

export function TicketsPage(): ReactElement {
  const { t } = useI18n();
  const [status, setStatus] = useState<TicketStatus | 'ALL'>('ALL');
  const params = new URLSearchParams({ limit: '50' });
  if (status !== 'ALL') params.set('status', status);

  const query = useQuery({
    queryKey: ['tickets', status],
    queryFn: () => apiRequest<PaginatedResponse<TicketDto>>(`/tickets?${params.toString()}`)
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">{t.tickets.title}</h1>
        <div className="flex flex-wrap gap-1">
          {STATUS_TABS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatus(st)}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-medium tabular-mono ${
                status === st ? 'border-brand bg-brand-soft text-brand' : 'border-subtle bg-surface'
              }`}
            >
              {st === 'ALL' ? t.common.all : t.ticketStatus[st]}
            </button>
          ))}
        </div>
      </div>

      <section className="overflow-x-auto rounded-lg border border-subtle bg-surface">
        {query.isLoading ? (
          <p className="p-4 text-xs text-[var(--pt-text-secondary)]">{t.tickets.loading}</p>
        ) : query.isError ? (
          <p className="p-4 text-xs text-red-500">{t.tickets.loadError}</p>
        ) : (query.data?.items.length ?? 0) === 0 ? (
          <p className="p-6 text-center text-xs text-[var(--pt-text-secondary)]">{t.tickets.empty}</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-subtle text-[var(--pt-text-secondary)]">
              <tr>
                <th className="px-3 py-2">{t.common.title}</th>
                <th className="px-3 py-2">{t.common.severity}</th>
                <th className="px-3 py-2">{t.common.status}</th>
                <th className="px-3 py-2">{t.tickets.feedback}</th>
                <th className="px-3 py-2">{t.tickets.createdUtc}</th>
              </tr>
            </thead>
            <tbody>
              {query.data?.items.map((ticket) => (
                <tr key={ticket.id} className="h-10 border-b border-subtle last:border-b-0">
                  <td className="px-3 font-medium">
                    <Link to={`/tickets/${ticket.id}`} className="text-brand hover:underline">
                      {ticket.title}
                    </Link>
                  </td>
                  <td className="px-3 tabular-mono">{t.severity[ticket.severity]}</td>
                  <td className="px-3 tabular-mono font-medium">{t.ticketStatus[ticket.status]}</td>
                  <td className="px-3 tabular-mono">{ticket.technicianFeedback ?? '—'}</td>
                  <td className="px-3 tabular-mono">{ticket.createdAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
