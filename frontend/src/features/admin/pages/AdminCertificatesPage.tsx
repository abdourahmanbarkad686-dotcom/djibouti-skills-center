import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { adminCertificateApi } from '../../../services/apiClient';
import { useDebounce } from '../../../hooks/useDebounce';
import type { ApiError } from '../../../types';
import axios from 'axios';

export function AdminCertificatesPage() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const debouncedQ = useDebounce(q, 400);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-certificates', debouncedQ, page],
    queryFn: () => adminCertificateApi.list({ q: debouncedQ || undefined, page, limit: 20 }),
  });

  async function handleRevoke(id: string, number: string) {
    if (!confirm(t('admin.certificatesPage.revokeConfirm', { number }))) return;
    setError(null);
    setBusyId(id);
    try {
      await adminCertificateApi.revoke(id);
      await queryClient.invalidateQueries({ queryKey: ['admin-certificates'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    } catch (err) {
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setError(err.response.data.error.message);
      } else {
        setError(t('admin.certificatesPage.failedToLoad'));
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('admin.certificatesPage.title')}</h1>
        <p className="mt-1 text-sm text-gray-600">{t('admin.certificatesPage.subtitle')}</p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <input
        type="text"
        value={q}
        onChange={(e) => { setQ(e.target.value); setPage(1); }}
        placeholder={t('admin.certificatesPage.searchPlaceholder')}
        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      />

      {isLoading && (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => <div key={i} className="h-20 bg-gray-100 rounded-xl animate-pulse" />)}
        </div>
      )}

      {isError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {t('admin.certificatesPage.failedToLoad')}
        </div>
      )}

      {data && data.items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <p className="text-sm text-gray-600">{t('admin.certificatesPage.noResults')}</p>
        </div>
      )}

      {data && data.items.length > 0 && (
        <>
          <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-start text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">{t('admin.certificatesPage.number')}</th>
                    <th className="text-start text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">{t('admin.certificatesPage.student')}</th>
                    <th className="text-start text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">{t('admin.certificatesPage.course')}</th>
                    <th className="text-start text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">{t('admin.certificatesPage.status')}</th>
                    <th className="text-end text-xs font-medium text-gray-500 uppercase tracking-wider px-4 py-3">{t('admin.certificatesPage.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.items.map((c) => {
                    const busy = busyId === c.id;
                    return (
                      <tr key={c.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <p className="text-sm font-mono text-gray-900">{c.number}</p>
                          <p className="text-xs text-gray-500">
                            {new Date(c.issuedAt).toLocaleDateString(i18n.language)}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm font-medium text-gray-900">{c.student.fullName}</p>
                          <p className="text-xs text-gray-500">{c.student.email}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm text-gray-700 truncate max-w-xs">{c.course.title}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                            c.status === 'VALID' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {c.status === 'VALID' ? t('admin.certificatesPage.valid') : t('admin.certificatesPage.revoked')}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-end">
                          {c.status === 'VALID' ? (
                            <button
                              onClick={() => handleRevoke(c.id, c.number)}
                              disabled={busy}
                              className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                              {busy ? t('admin.certificatesPage.revoking') : t('admin.certificatesPage.revoke')}
                            </button>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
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