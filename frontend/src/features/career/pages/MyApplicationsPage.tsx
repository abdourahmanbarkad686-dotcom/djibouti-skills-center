import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { studentCareerApi } from '../../../services/apiClient';
import type { ApplicationStatus } from '../../../types';

const STATUS_STYLE: Record<ApplicationStatus, string> = {
  PENDING: 'bg-gray-100 text-gray-700',
  REVIEWED: 'bg-blue-100 text-blue-800',
  SHORTLISTED: 'bg-green-100 text-green-800',
  ACCEPTED: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-red-100 text-red-800',
  WITHDRAWN: 'bg-slate-100 text-slate-700',
};

export function MyApplicationsPage() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['my-applications'],
    queryFn: () => studentCareerApi.listMyApplications(),
  });

  async function withdraw(id: string, jobTitle: string) {
    if (!confirm(t('careers.confirmWithdraw', { job: jobTitle }))) return;
    await studentCareerApi.withdraw(id);
    await queryClient.invalidateQueries({ queryKey: ['my-applications'] });
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
        {t('common.error')}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="text-center py-16 max-w-md mx-auto">
        <div className="text-5xl mb-4">📄</div>
        <h1 className="text-2xl font-bold text-gray-900">{t('careers.noApplications')}</h1>
        <p className="mt-2 text-sm text-gray-600">{t('careers.noApplicationsDesc')}</p>
        <Link
          to="/jobs"
          className="mt-6 inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          {t('careers.browseJobs')}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('careers.myApplications')}</h1>
        <p className="mt-1 text-sm text-gray-600">
          {t('careers.applicationsCount', { count: data.length })}
        </p>
      </div>

      <div className="space-y-3">
        {data.map((app) => (
          <div
            key={app.id}
            className="rounded-2xl border border-gray-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center gap-4"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span
                  className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_STYLE[app.status]}`}
                >
                  {t(`careers.status_${app.status}`)}
                </span>
                <span className="text-xs text-gray-500">
                  {t(`careers.type_${app.job.type}`)}
                </span>
              </div>
              <Link
                to={`/jobs/${app.job.id}`}
                className="text-base font-semibold text-gray-900 hover:text-blue-600"
              >
                {app.job.title}
              </Link>
              <p className="mt-1 text-sm text-gray-600">
                {app.job.company.name} · {app.job.location ?? '—'}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {t('careers.appliedOn', {
                  date: new Date(app.appliedAt).toLocaleDateString(i18n.language, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  }),
                })}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <Link
                to={`/jobs/${app.job.id}`}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
              >
                {t('careers.viewJob')}
              </Link>
              {app.status === 'PENDING' && (
                <button
                  onClick={() => withdraw(app.id, app.job.title)}
                  className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  {t('careers.withdraw')}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}