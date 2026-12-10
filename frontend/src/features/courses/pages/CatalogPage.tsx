import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { courseApi } from '../../../services/apiClient';
import { CourseCard } from '../components/CourseCard';
import { CourseFilters, type FilterState } from '../components/CourseFilters';
import { useDebounce } from '../../../hooks/useDebounce';

const initialFilters: FilterState = {
  q: '',
  category: '',
  level: '',
  language: '',
};

export function CatalogPage() {
  const { t } = useTranslation();
  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [page, setPage] = useState(1);
  const debouncedQ = useDebounce(filters.q, 400);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['courses', debouncedQ, filters.level, filters.language, page],
    queryFn: () =>
      courseApi.list({
        q: debouncedQ || undefined,
        level: filters.level || undefined,
        language: filters.language || undefined,
        page,
        limit: 12,
      }),
  });

  function handleFiltersChange(next: FilterState) {
    setFilters(next);
    setPage(1);
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('catalog.title')}</h1>
        <p className="mt-1 text-sm text-gray-600">{t('catalog.subtitle')}</p>
      </div>

      <CourseFilters value={filters} onChange={handleFiltersChange} />

      <div className="mt-8">
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="rounded-2xl border border-gray-200 bg-white h-72 animate-pulse"
              />
            ))}
          </div>
        )}

        {isError && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {(error as { message?: string })?.message || t('common.error')}
          </div>
        )}

        {data && data.items.length === 0 && (
          <div className="text-center py-16">
            <p className="text-gray-500">{t('catalog.noResults')}</p>
          </div>
        )}

        {data && data.items.length > 0 && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {data.items.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>

            {data.meta.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-between">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {t('common.previous')}
                </button>
                <span className="text-sm text-gray-500">
                  {t('catalog.page', {
                    page: data.meta.page,
                    total: data.meta.totalPages,
                  })}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(data.meta.totalPages, p + 1))}
                  disabled={page === data.meta.totalPages}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {t('common.next')}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}