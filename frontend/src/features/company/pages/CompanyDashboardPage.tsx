import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { companyApi } from '../../../services/apiClient';

const STATUS_STYLE: Record<string, string> = {
  DRAFT: 'bg-gray-100 text-gray-700',
  PUBLISHED: 'bg-green-100 text-green-800',
  CLOSED: 'bg-red-100 text-red-800',
  ARCHIVED: 'bg-slate-100 text-slate-700',
};

export function CompanyDashboardPage() {
  const { t } = useTranslation();

  const { data: company } = useQuery({
    queryKey: ['my-company'],
    queryFn: () => companyApi.getMyCompany(),
  });

  const { data: jobs, isLoading } = useQuery({
    queryKey: ['company-jobs'],
    queryFn: () => companyApi.listMyJobs(),
    enabled: !!company,
  });

  const totalJobs = jobs?.length ?? 0;
  const publishedJobs = jobs?.filter((j) => j.status === 'PUBLISHED').length ?? 0;
  const totalApplications = jobs?.reduce((s, j) => s + j.applicationCount, 0) ?? 0;

  if (!company) {
    return (
      <div className="max-w-2xl">
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <h1 className="text-2xl font-bold text-gray-900">
            {t('company.setupTitle')}
          </h1>
          <p className="mt-2 text-sm text-gray-600">{t('company.setupDesc')}</p>
          <Link
            to="/company/profile"
            className="mt-6 inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            {t('company.setupProfile')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{company.name}</h1>
        <p className="mt-1 text-sm text-gray-600">{t('company.dashboardSubtitle')}</p>
      </div>

      {!company.verifiedAt && !company.rejectionReason && (
        <div className="rounded-2xl border border-yellow-200 bg-yellow-50 p-5">
          <h2 className="text-base font-semibold text-yellow-900">
            {t('company.awaitingVerification')}
          </h2>
          <p className="mt-1 text-sm text-yellow-800">
            {t('company.awaitingVerificationDesc')}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label={t('company.statJobs')} value={totalJobs} accent="blue" />
        <StatCard label={t('company.statPublished')} value={publishedJobs} accent="green" />
        <StatCard label={t('company.statApplications')} value={totalApplications} accent="yellow" />
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h2 className="text-base font-semibold text-gray-900">{t('company.recentJobs')}</h2>
          <Link
            to="/company/jobs/new"
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            + {t('company.postJob')}
          </Link>
        </div>

        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : jobs && jobs.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-gray-600">{t('company.noJobsYet')}</p>
            <Link
              to="/company/jobs/new"
              className="mt-4 inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              {t('company.postFirstJob')}
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {jobs!.slice(0, 5).map((job) => (
              <li
                key={job.id}
                className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-gray-50"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full ${STATUS_STYLE[job.status]}`}
                    >
                      {job.status}
                    </span>
                    <span className="text-xs text-gray-500">
                      {t(`careers.type_${job.type}`)}
                    </span>
                  </div>
                  <Link
                    to={`/company/jobs/${job.id}`}
                    className="mt-1 block text-sm font-medium text-gray-900 hover:text-blue-600 truncate"
                  >
                    {job.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {job.applicationCount} {t('company.applicants')}
                  </p>
                </div>
                <Link
                  to={`/company/jobs/${job.id}`}
                  className="shrink-0 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                >
                  {t('company.view')}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent: 'blue' | 'green' | 'yellow';
}) {
  const cls = {
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    yellow: 'bg-yellow-50 text-yellow-700',
  }[accent];

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5">
      <div className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${cls} text-lg font-bold`}>
        {value}
      </div>
      <p className="mt-3 text-sm font-medium text-gray-700">{label}</p>
    </div>
  );
}