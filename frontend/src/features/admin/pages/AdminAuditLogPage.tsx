import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../../services/apiClient';
import { useDebounce } from '../../../hooks/useDebounce';

const ACTION_ICON: Record<string, string> = {
  COURSE_APPROVED: '✅',
  COURSE_REJECTED: '❌',
  USER_SUSPENDED: '🚫',
  USER_ACTIVATED: '🔓',
  CATEGORY_CREATED: '➕',
  CATEGORY_UPDATED: '✏️',
  CATEGORY_DELETED: '🗑️',
  SKILL_CREATED: '➕',
  SKILL_UPDATED: '✏️',
  SKILL_DELETED: '🗑️',
  CERTIFICATE_REVOKED: '🚫',
  COMPANY_VERIFIED: '✅',
  COMPANY_REJECTED: '❌',
};

export function AdminAuditLogPage() {
  const { t, i18n } = useTranslation();
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const debouncedAction = useDebounce(action, 400);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-audit-logs', debouncedAction, page],
    queryFn: () => adminApi.listAuditLogs({ action: debouncedAction || undefined, page, limit: 30 }),
  });

  function renderMetadata(metadata: Record<string, unknown> | null): string {
    if (!metadata) return '';
    const parts: string[] = [];
    if (typeof metadata.title === 'string') parts.push(`"${metadata.title}"`);
    if (typeof metadata.name === 'string' && metadata.name !== metadata.title) parts.push(`"${metadata.name}"`);
    if (typeof metadata.email === 'string') parts.push(metadata.email);
    if (typeof metadata.reason === 'string') parts.push(`Reason: ${metadata.reason}`);
    return parts.join(' · ');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('admin.auditLogPage.title')}</h1>
        <p className="mt-1 text-sm text-gray-600">{t('admin.auditLogPage.subtitle')}</p>
      </div>

      <input
        type="text"
        value={action}
        onChange={(e) => { setAction(e.target.value); setPage(1); }}
        placeholder={t('admin.auditLogPage.filterPlaceholder')}
        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      />

      {isLoading && (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />)}
        </div>
      )}

      {isError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {t('admin.auditLogPage.failedToLoad')}
        </div>
      )}

      {data && data.items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <p className="text-sm text-gray-600">{t('admin.auditLogPage.noResults')}</p>
        </div>
      )}

      {data && data.items.length > 0 && (
        <>
          <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
            <ul className="divide-y divide-gray-100">
              {data.items.map((entry) => {
                const icon = ACTION_ICON[entry.action] ?? '•';
                const metaLine = renderMetadata((entry.metadata as Record<string, unknown> | null) ?? null);
                const actionLabel = t(`admin.actions.${entry.action}`, { defaultValue: entry.action });
                return (
                  <li key={entry.id} className="px-5 py-4">
                    <div className="flex items-start gap-3">
                      <span className="text-lg shrink-0 mt-0.5" aria-hidden="true">{icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="rounded-full bg-gray-100 text-gray-700 px-2 py-0.5 text-xs font-mono">{entry.action}</span>
                          <span className="text-xs text-gray-500">{entry.targetType}</span>
                        </div>
                        <p className="mt-1 text-sm text-gray-900">
                          <strong>{entry.actor.fullName}</strong>{' '}
                          <span className="text-gray-500">({entry.actor.email})</span> — {actionLabel}
                        </p>
                        {metaLine && <p className="mt-0.5 text-xs text-gray-600">{metaLine}</p>}
                        <p className="mt-1 text-xs text-gray-400">
                          {new Date(entry.createdAt).toLocaleString(i18n.language, {
                            year: 'numeric', month: 'short', day: '2-digit',
                            hour: '2-digit', minute: '2-digit',
                          })}
                          {entry.targetId && (
                            <>
                              {' · '}
                              <span className="font-mono">{entry.targetId.slice(0, 8)}…</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {data.meta.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                {t('admin.auditLogPage.showing', {
                  from: (data.meta.page - 1) * data.meta.limit + 1,
                  to: Math.min(data.meta.page * data.meta.limit, data.meta.total),
                  total: data.meta.total,
                })}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={data.meta.page === 1}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {t('common.previous')}
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(data.meta.totalPages, p + 1))}
                  disabled={data.meta.page === data.meta.totalPages}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {t('common.next')}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}