import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { companyApi } from '../../../services/apiClient';

const STATUS_STYLE: Record<string, string> = {
  DRAFT: 'bg-gray-100 text-gray-700',
  PUBLISHED: 'bg-green-100 text-green-800',
  CLOSED: 'bg-red-100 text-red-800',
  ARCHIVED: 'bg-slate-100 text-slate-700',
};

export function CompanyJobsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { data: jobs, isLoading, isError } = useQuery({
    queryKey: ['company-jobs'],
    queryFn: () => companyApi.listMyJobs(),
  });

  async function handleClose(id: string, title: string) {
    if (!confirm(t('company.confirmClose', { title }))) return;
    await companyApi.closeJob(id);
    await queryClient.invalidateQueries({ queryKey: ['company-jobs'] });
  }

  async function handleDelete(id: string, title: string) {
    if (!confirm(t('company.confirmDelete', { title }))) return;
    await companyApi.deleteJob(id);
    await queryClient.invalidateQueries({ queryKey: ['company-jobs'] });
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

  if (!jobs || jobs.length === 0) {
    return (
      <div className="text-center py-16 max-w-md mx-auto">
        <h1 className="text-2xl font-bold text-gray-900">{t('company.noJobsYet')}</h1>
        <p className="mt-2 text-sm text-gray-600">{t('company.noJobsDesc')}</p>
        <Link
          to="/company/jobs/new"
          className="mt-6 inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          {t('company.postFirstJob')}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('company.jobs')}</h1>
          <p className="mt-1 text-sm text-gray-600">
            {jobs.length} {jobs.length === 1 ? t('company.jobSingular') : t('company.jobPlural')}
          </p>
        </div>
        <Link
          to="/company/jobs/new"
          className="inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          + {t('company.postJob')}
        </Link>
      </div>

      <div className="space-y-3">
        {jobs.map((job) => (
          <div
            key={job.id}
            className="rounded-2xl border border-gray-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center gap-4"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span
                  className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_STYLE[job.status]}`}
                >
                  {job.status}
                </span>
                <span className="text-xs text-gray-500">
                  {t(`careers.type_${job.type}`)}
                </span>
                <span className="text-xs text-gray-400">·</span>
                <span className="text-xs text-gray-500">
                  {t(`careers.level_${job.level}`)}
                </span>
              </div>
              <h2 className="text-base font-semibold text-gray-900">{job.title}</h2>
              <p className="mt-1 text-sm text-gray-600">
                {job.location ?? '—'} · {job.applicationCount}{' '}
                {t('company.applicants')}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <Link
                to={`/company/jobs/${job.id}`}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
              >
                {t('company.viewApplicants')} ({job.applicationCount})
              </Link>
              {job.status === 'PUBLISHED' && (
                <button
                  onClick={() => handleClose(job.id, job.title)}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                >
                  {t('company.closeJob')}
                </button>
              )}
              {(job.status === 'DRAFT' || job.status === 'CLOSED') && (
                <button
                  onClick={() => handleDelete(job.id, job.title)}
                  className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  {t('common.delete')}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}