import { useState, type ReactElement } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CreateUserRequestSchema,
  type AuditLogDto,
  type CreateUserRequest,
  type PaginatedResponse,
  type UserSummaryDto
} from '@physiotwin/shared';
import { apiRequest } from '../../api/client';
import { useI18n } from '../../i18n/useI18n';

export function UsersAdminPage(): ReactElement {
  const { t } = useI18n();
  const [tab, setTab] = useState<'users' | 'audit'>('users');
  const queryClient = useQueryClient();

  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: () => apiRequest<PaginatedResponse<UserSummaryDto>>('/users?page=1&limit=50')
  });

  const auditQuery = useQuery({
    queryKey: ['audit-logs'],
    queryFn: () => apiRequest<PaginatedResponse<AuditLogDto>>('/audit-logs?page=1&limit=50'),
    enabled: tab === 'audit'
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<CreateUserRequest>({
    resolver: zodResolver(CreateUserRequestSchema),
    defaultValues: { role: 'FIELD_TECHNICIAN' }
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateUserRequest) =>
      apiRequest('/users', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: () => {
      reset();
      void queryClient.invalidateQueries({ queryKey: ['users'] });
    }
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (params: { id: string; isActive: boolean }) =>
      apiRequest(`/users/${params.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: params.isActive })
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['users'] });
    }
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">{t.admin.usersTitle}</h1>
        <div className="flex rounded-md border border-subtle bg-surface p-0.5 text-xs font-medium">
          <button type="button" onClick={() => setTab('users')} className={`rounded px-3 py-1.5 ${tab === 'users' ? 'bg-brand text-white' : 'text-[var(--pt-text-secondary)]'}`}>{t.admin.usersTab}</button>
          <button type="button" onClick={() => setTab('audit')} className={`rounded px-3 py-1.5 ${tab === 'audit' ? 'bg-brand text-white' : 'text-[var(--pt-text-secondary)]'}`}>{t.admin.auditTab}</button>
        </div>
      </div>

      {tab === 'users' ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <section className="rounded-lg border border-subtle bg-surface p-4">
            <h2 className="mb-3 text-sm font-semibold">{t.admin.createUser}</h2>
            <form onSubmit={(e) => void handleSubmit((v) => createMutation.mutate(v))(e)} className="space-y-2.5">
              <input {...register('fullName')} placeholder={t.admin.fullNamePlaceholder} className="w-full rounded-md border border-subtle bg-elevated px-3 py-1.5 text-xs" />
              {errors.fullName !== undefined && <p className="text-[11px] text-red-500">{errors.fullName.message}</p>}
              <input {...register('email')} type="email" placeholder={t.admin.emailPlaceholder} className="w-full rounded-md border border-subtle bg-elevated px-3 py-1.5 text-xs" />
              <input {...register('password')} type="password" placeholder={t.admin.passwordPlaceholder} className="w-full rounded-md border border-subtle bg-elevated px-3 py-1.5 text-xs" />
              <select {...register('role')} className="w-full rounded-md border border-subtle bg-elevated px-3 py-1.5 text-xs">
                <option value="FIELD_TECHNICIAN">FIELD_TECHNICIAN</option>
                <option value="MAINTENANCE_ENGINEER">MAINTENANCE_ENGINEER</option>
                <option value="SYSTEM_ADMIN">SYSTEM_ADMIN</option>
              </select>
              <button type="submit" disabled={createMutation.isPending} className="w-full rounded-md bg-brand py-1.5 text-xs font-medium text-white hover:bg-brand-hover">
                {createMutation.isPending ? t.admin.creating : t.admin.createAccount}
              </button>
            </form>
          </section>

          <section className="overflow-x-auto rounded-lg border border-subtle bg-surface lg:col-span-2">
            {usersQuery.isLoading ? (
              <p className="p-4 text-xs text-[var(--pt-text-secondary)]">{t.admin.loadingUsers}</p>
            ) : usersQuery.isError ? (
              <p className="p-4 text-xs text-red-500">{t.admin.usersError}</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-subtle text-[var(--pt-text-secondary)]">
                  <tr>
                    <th className="px-3 py-2">{t.common.name}</th>
                    <th className="px-3 py-2">{t.common.email}</th>
                    <th className="px-3 py-2">{t.common.role}</th>
                    <th className="px-3 py-2">{t.common.state}</th>
                    <th className="px-3 py-2">{t.common.action}</th>
                  </tr>
                </thead>
                <tbody>
                  {usersQuery.data?.items.map((u) => (
                    <tr key={u.id} className="h-9 border-b border-subtle last:border-b-0">
                      <td className="px-3 font-medium">{u.fullName}</td>
                      <td className="px-3 tabular-mono">{u.email}</td>
                      <td className="px-3 tabular-mono">{u.role}</td>
                      <td className="px-3">{u.isActive ? t.admin.active : t.admin.disabled}</td>
                      <td className="px-3">
                        <button type="button" onClick={() => toggleActiveMutation.mutate({ id: u.id, isActive: !u.isActive })} className="rounded border border-subtle px-2 py-0.5 hover:border-strong">
                          {u.isActive ? t.admin.disable : t.admin.enable}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      ) : (
        <section className="overflow-x-auto rounded-lg border border-subtle bg-surface">
          {auditQuery.isLoading ? (
            <p className="p-4 text-xs text-[var(--pt-text-secondary)]">{t.admin.loadingAudit}</p>
          ) : auditQuery.isError ? (
            <p className="p-4 text-xs text-red-500">{t.admin.auditError}</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-subtle text-[var(--pt-text-secondary)]">
                <tr>
                  <th className="px-3 py-2">{t.common.utcTime}</th>
                  <th className="px-3 py-2">{t.common.action}</th>
                  <th className="px-3 py-2">{t.admin.entity}</th>
                  <th className="px-3 py-2">IP</th>
                </tr>
              </thead>
              <tbody>
                {auditQuery.data?.items.map((log) => (
                  <tr key={log.id} className="h-9 border-b border-subtle last:border-b-0">
                    <td className="px-3 tabular-mono">{log.createdAt}</td>
                    <td className="px-3 tabular-mono font-medium">{log.action}</td>
                    <td className="px-3 tabular-mono">{log.entityType}</td>
                    <td className="px-3 tabular-mono">{log.ipAddress ?? '—'}</td>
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
