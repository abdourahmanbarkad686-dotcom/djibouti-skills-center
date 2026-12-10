import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { careerApi } from '../../../services/apiClient';
import { useDebounce } from '../../../hooks/useDebounce';
import { JobCard } from '../components/JobCard';
import type { JobType, JobLevel } from '../../../types';

export function JobsCatalogPage() {
  const { t } = useTranslation();
  const [q, setQ] = useState('');
  const [type, setType] = useState<'' | JobType>('');
  const [level, setLevel] = useState<'' | JobLevel>('');
  const [remote, setRemote] = useState<'' | 'true' | 'false'>('');
  const [page, setPage] = useState(1);
  const debouncedQ = useDebounce(q, 400);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['jobs', debouncedQ, type, level, remote, page],
    queryFn: () =>
      careerApi.listJobs({
        q: debouncedQ || undefined,
        type: type || undefined,
        level: level || undefined,
        remote: remote || undefined,
        page,
        limit: 12,
      }),
  });

  function withReset<T>(setter: (v: T) => void) {
    return (v: T) => {
      setter(v);
      setPage(1);
    };
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('careers.title')}</h1>
        <p className="mt-1 text-sm text-gray-600">{t('careers.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-8">
        <input
          type="text"
          value={q}
          onChange={(e) => withReset(setQ)(e.target.value)}
          placeholder={t('careers.searchPlaceholder')}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        <select
          value={type}
          onChange={(e) => withReset(setType)(e.target.value as '' | JobType)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">{t('careers.allTypes')}</option>
          <option value="JOB">{t('careers.type_JOB')}</option>
          <option value="INTERNSHIP">{t('careers.type_INTERNSHIP')}</option>
        </select>
        <select
          value={level}
          onChange={(e) => withReset(setLevel)(e.target.value as '' | JobLevel)}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">{t('careers.allLevels')}</option>
          <option value="ENTRY">{t('careers.level_ENTRY')}</option>
          <option value="MID">{t('careers.level_MID')}</option>
          <option value="SENIOR">{t('careers.level_SENIOR')}</option>
          <option value="LEAD">{t('careers.level_LEAD')}</option>
        </select>
        <select
          value={remote}
          onChange={(e) => withReset(setRemote)(e.target.value as '' | 'true' | 'false')}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">{t('careers.allLocations')}</option>
          <option value="true">{t('careers.remoteOnly')}</option>
          <option value="false">{t('careers.onsiteOnly')}</option>
        </select>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="rounded-2xl border border-gray-200 bg-white h-48 animate-pulse" />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {t('common.error')}
        </div>
      )}

      {data && data.items.length === 0 && (
        <div className="text-center py-16">
          <p className="text-gray-500">{t('careers.noResults')}</p>
        </div>
      )}

      {data && data.items.length > 0 && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.items.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>

          {data.meta.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-between">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50"
              >
                {t('common.previous')}
              </button>
              <span className="text-sm text-gray-500">
                {t('catalog.page', { page: data.meta.page, total: data.meta.totalPages })}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(data.meta.totalPages, p + 1))}
                disabled={page === data.meta.totalPages}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50"
              >
                {t('common.next')}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}