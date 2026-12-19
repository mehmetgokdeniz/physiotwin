import { useState, type ReactElement } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { TechnicianFeedbackType, TicketDto } from '@physiotwin/shared';
import { apiRequest } from '../../api/client';
import { ChecklistMarkdownView } from '../../components/tickets/ChecklistMarkdownView';
import { useI18n } from '../../i18n/useI18n';
import { useAuthStore } from '../../stores/auth.store';

export function TicketDetailPage(): ReactElement {
  const { t } = useI18n();
  const { id } = useParams<{ id: string }>();
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const [feedback, setFeedback] = useState<TechnicianFeedbackType>('TRUE_FAULT');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const ticketQuery = useQuery({
    queryKey: ['ticket', id],
    queryFn: () => apiRequest<TicketDto>(`/tickets/${id}`),
    enabled: Boolean(id)
  });

  const action = useMutation({
    mutationFn: (req: { path: string; body?: unknown }) =>
      apiRequest<TicketDto>(req.path, {
        method: 'PATCH',
        body: req.body !== undefined ? JSON.stringify(req.body) : '{}'
      }),
    onSuccess: () => {
      setError(null);
      setNotes('');
      void qc.invalidateQueries({ queryKey: ['ticket', id] });
      void qc.invalidateQueries({ queryKey: ['tickets'] });
    },
    onError: (err: Error) => setError(err.message)
  });

  const ticket = ticketQuery.data;
  const isEngineerOrAdmin =
    user?.role === 'MAINTENANCE_ENGINEER' || user?.role === 'SYSTEM_ADMIN';

  if (ticketQuery.isLoading) {
    return <p className="text-xs text-[var(--pt-text-secondary)]">{t.tickets.loadingOne}</p>;
  }
  if (ticket === undefined) {
    return <p className="text-xs text-red-500">{t.tickets.notFound}</p>;
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <div className="rounded-lg border border-subtle bg-surface p-4">
          <p className="text-[11px] font-medium text-[var(--pt-text-secondary)] tabular-mono">
            {t.severity[ticket.severity]} · {t.ticketStatus[ticket.status]} · {ticket.rootCauseKey}
          </p>
          <h1 className="mt-1 text-xl font-semibold">{ticket.title}</h1>
          {ticket.rootCauseAi !== null && (
            <p className="mt-2 text-xs text-[var(--pt-text-secondary)]">{ticket.rootCauseAi}</p>
          )}
        </div>
        <ChecklistMarkdownView
          markdown={ticket.checklistMarkdown}
          citations={ticket.citationsJson}
        />
      </div>

      <aside className="space-y-3 rounded-lg border border-subtle bg-surface p-4">
        <h2 className="text-sm font-semibold">{t.tickets.workflowTitle}</h2>
        {error !== null && (
          <p className="rounded border border-red-500/40 bg-red-500/10 p-2 text-xs text-red-500">
            {error}
          </p>
        )}

        {ticket.status === 'OPEN' && (
          <button
            type="button"
            onClick={() => action.mutate({ path: `/tickets/${ticket.id}/claim` })}
            className="w-full rounded-md bg-brand py-2 text-xs font-medium text-white hover:bg-brand-hover"
          >
            {t.tickets.claim}
          </button>
        )}

        {ticket.status === 'IN_PROGRESS' && (
          <div className="space-y-2">
            <select
              value={feedback}
              onChange={(e) => setFeedback(e.target.value as TechnicianFeedbackType)}
              className="w-full rounded-md border border-subtle bg-elevated px-2 py-1.5 text-xs"
            >
              <option value="TRUE_FAULT">TRUE_FAULT</option>
              <option value="FALSE_ALARM">FALSE_ALARM</option>
              <option value="SENSOR_DRIFT">SENSOR_DRIFT</option>
            </select>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder={t.tickets.resolutionPlaceholder}
              className="w-full rounded-md border border-subtle bg-elevated p-2 text-xs"
            />
            <button
              type="button"
              onClick={() =>
                action.mutate({
                  path: `/tickets/${ticket.id}/submit-review`,
                  body: { technicianFeedback: feedback, feedbackNotes: notes }
                })
              }
              className="w-full rounded-md bg-brand py-2 text-xs font-medium text-white hover:bg-brand-hover"
            >
              {t.tickets.submitReview}
            </button>
          </div>
        )}

        {ticket.status === 'IN_REVIEW' && isEngineerOrAdmin && (
          <div className="space-y-2">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder={t.tickets.approvalPlaceholder}
              className="w-full rounded-md border border-subtle bg-elevated p-2 text-xs"
            />
            <button
              type="button"
              onClick={() =>
                action.mutate({
                  path: `/tickets/${ticket.id}/close`,
                  body: { engineerNotes: notes || undefined }
                })
              }
              className="w-full rounded-md bg-emerald-600 py-2 text-xs font-medium text-white hover:bg-emerald-700"
            >
              {t.tickets.approveClose}
            </button>
            <button
              type="button"
              onClick={() =>
                action.mutate({
                  path: `/tickets/${ticket.id}/reject-review`,
                  body: { reason: notes || 'Re-inspection requested' }
                })
              }
              className="w-full rounded-md border border-subtle bg-elevated py-2 text-xs font-medium hover:border-strong"
            >
              {t.tickets.rejectReview}
            </button>
          </div>
        )}

        {ticket.status === 'IN_REVIEW' && !isEngineerOrAdmin && (
          <p className="text-xs text-[var(--pt-text-secondary)]">{t.tickets.awaitingEngineer}</p>
        )}
      </aside>
    </div>
  );
}
