import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { adminReviewsApi } from '../../../services/apiClient';
import { useDebounce } from '../../../hooks/useDebounce';
import { StarRating } from '../../../components/StarRating';
import type { ApiError } from '../../../types';
import axios from 'axios';

export function AdminReviewsPage() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const debouncedQ = useDebounce(q, 400);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-reviews', debouncedQ, page],
    queryFn: () => adminReviewsApi.list({ q: debouncedQ || undefined, page, limit: 20 }),
  });

  async function handleDelete(id: string) {
    if (!confirm(t('admin.reviewsPage.deleteConfirm'))) return;
    setError(null);
    setBusyId(id);
    try {
      await adminReviewsApi.delete(id);
      await queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    } catch (err) {
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setError(err.response.data.error.message);
      } else {
        setError(t('admin.reviewsPage.failedToLoad'));
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {t('admin.reviewsPage.title')}
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          {t('admin.reviewsPage.subtitle')}
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <input
        type="text"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setPage(1);
        }}
        placeholder={t('admin.reviewsPage.searchPlaceholder')}
        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      />

      {isLoading && (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {t('admin.reviewsPage.failedToLoad')}
        </div>
      )}

      {data && data.items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <p className="text-sm text-gray-600">{t('admin.reviewsPage.noReviews')}</p>
        </div>
      )}

      {data && data.items.length > 0 && (
        <>
          <div className="space-y-3">
            {data.items.map((r) => {
              const busy = busyId === r.id;
              return (
                <div key={r.id} className="rounded-2xl border border-gray-200 bg-white p-4">
                  <div className="flex items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <StarRating value={r.rating} size="sm" />
                        <span className="text-xs text-gray-500">
                          {new Date(r.createdAt).toLocaleDateString(i18n.language, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 whitespace-pre-line line-clamp-4">
                        {r.comment ?? '—'}
                      </p>
                      <p className="mt-2 text-xs text-gray-500">
                        {t('admin.reviewsPage.by')}{' '}
                        <strong className="text-gray-800">{r.user.fullName}</strong>{' '}
                        ({r.user.email}) ·{' '}
                        <Link
                          to={`/courses/${r.course.slug}`}
                          className="text-blue-600 hover:underline"
                        >
                          {r.course.title}
                        </Link>
                      </p>
                    </div>
                    <button
                      onClick={() => handleDelete(r.id)}
                      disabled={busy}
                      className="shrink-0 rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      {busy
                        ? t('admin.reviewsPage.deleting')
                        : t('admin.reviewsPage.delete')}
                    </button>
                  </div>
                </div>
              );
            })}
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