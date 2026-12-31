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
  const isVerified = !!company?.verifiedAt;

  if (!company) {
    return (
      <div className="max-w-2xl">
        <div className="rounded-3xl border-2 border-dashed border-gray-300 bg-white p-12 text-center">
          <div className="text-5xl mb-3">🏢</div>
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
      {/* Hero */}
      <div className="rounded-3xl bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-600 text-white p-8 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-sm opacity-80">Employer dashboard</p>
            <h1 className="text-3xl md:text-4xl font-bold mt-1 flex items-center gap-2">
              {company.name}
              {isVerified && (
                <span
                  className="inline-flex items-center gap-1 text-xs font-medium bg-white/20 backdrop-blur px-2 py-1 rounded-full"
                  title="Verified employer"
                >
                  ✓ Verified
                </span>
              )}
            </h1>
            <p className="mt-2 text-sm opacity-90">{t('company.dashboardSubtitle')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/company/jobs/new"
              className="rounded-lg bg-white text-blue-700 hover:bg-blue-50 px-4 py-2.5 text-sm font-semibold transition-colors shadow-sm"
            >
              + Post a job
            </Link>
            <Link
              to="/company/profile"
              className="rounded-lg bg-white/20 hover:bg-white/30 backdrop-blur px-4 py-2.5 text-sm font-medium border border-white/30 transition-colors"
            >
              Company profile
            </Link>
          </div>
        </div>
      </div>

      {/* Verification banners */}
      {!company.verifiedAt && !company.rejectionReason && (
        <div className="rounded-2xl border border-yellow-200 bg-yellow-50 p-5 flex items-start gap-3">
          <span className="text-2xl">⏳</span>
          <div className="flex-1">
            <h2 className="text-base font-semibold text-yellow-900">
              {t('company.awaitingVerification')}
            </h2>
            <p className="mt-1 text-sm text-yellow-800">
              {t('company.awaitingVerificationDesc')}
            </p>
          </div>
        </div>
      )}

      {company.rejectionReason && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 flex items-start gap-3">
          <span className="text-2xl">⚠️</span>
          <div className="flex-1">
            <h2 className="text-base font-semibold text-red-900">
              Verification rejected
            </h2>
            <p className="mt-1 text-sm text-red-800">{company.rejectionReason}</p>
            <Link
              to="/company/profile"
              className="mt-3 inline-block rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Update company profile
            </Link>
          </div>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon="📋"
          label={t('company.statJobs')}
          value={totalJobs}
          accent="blue"
        />
        <StatCard
          icon="✅"
          label={t('company.statPublished')}
          value={publishedJobs}
          accent="green"
        />
        <StatCard
          icon="👥"
          label={t('company.statApplications')}
          value={totalApplications}
          accent="yellow"
        />
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <QuickAction
          to="/company/jobs/new"
          icon="📢"
          accent="blue"
          title="Post a job"
          subtitle="Find candidates from the platform"
        />
        <QuickAction
          to="/company/jobs"
          icon="📁"
          accent="green"
          title="Manage jobs"
          subtitle="Edit, close, or archive listings"
        />
        <QuickAction
          to="/company/profile"
          icon="🏢"
          accent="purple"
          title="Company profile"
          subtitle="Update logo, description, and details"
        />
      </div>

      {/* Recent jobs */}
      <div className="rounded-2xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h2 className="text-base font-semibold text-gray-900">
            {t('company.recentJobs')}
          </h2>
          <Link
            to="/company/jobs"
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            View all →
          </Link>
        </div>

        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : jobs && jobs.length === 0 ? (
          <div className="p-12 text-center">
            <div className="text-5xl mb-3">📭</div>
            <p className="text-base font-semibold text-gray-900">
              {t('company.noJobsYet')}
            </p>
            <p className="mt-1 text-sm text-gray-600 max-w-md mx-auto">
              Post your first job to start receiving applications from learners
              who have completed relevant courses.
            </p>
            <Link
              to="/company/jobs/new"
              className="mt-5 inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              {t('company.postFirstJob')}
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {jobs!.slice(0, 5).map((job) => (
              <li
                key={job.id}
                className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-gray-50 transition-colors"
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
                    {job.isRemote && (
                      <span className="text-xs font-medium text-emerald-700">
                        · Remote
                      </span>
                    )}
                  </div>
                  <Link
                    to={`/company/jobs/${job.id}`}
                    className="mt-1 block text-sm font-medium text-gray-900 hover:text-blue-600 truncate"
                  >
                    {job.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-gray-500">
                    {job.applicationCount}{' '}
                    {t('company.applicants')}
                    {job.location && ` · ${job.location}`}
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

// ---------- Local helpers ----------

function StatCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: string;
  label: string;
  value: number;
  accent: 'blue' | 'green' | 'yellow' | 'purple';
}) {
  const cls = {
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    green: 'bg-green-50 text-green-700 border-green-200',
    yellow: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
  }[accent];

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 hover:shadow-md transition-shadow">
      <div
        className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border ${cls} text-xl mb-3`}
      >
        {icon}
      </div>
      <p className="text-2xl font-bold text-gray-900 tabular-nums">{value}</p>
      <p className="mt-0.5 text-sm font-medium text-gray-600">{label}</p>
    </div>
  );
}

function QuickAction({
  to,
  icon,
  accent,
  title,
  subtitle,
}: {
  to: string;
  icon: string;
  accent: 'blue' | 'green' | 'yellow' | 'purple';
  title: string;
  subtitle: string;
}) {
  const cls = {
    blue: 'bg-blue-50 border-blue-200',
    green: 'bg-green-50 border-green-200',
    yellow: 'bg-yellow-50 border-yellow-200',
    purple: 'bg-purple-50 border-purple-200',
  }[accent];

  return (
    <Link
      to={to}
      className="rounded-2xl border border-gray-200 bg-white p-5 hover:border-blue-300 hover:shadow-md transition-all"
    >
      <div
        className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border ${cls} text-xl mb-3`}
      >
        {icon}
      </div>
      <p className="text-base font-semibold text-gray-900">{title}</p>
      <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
    </Link>
  );
}