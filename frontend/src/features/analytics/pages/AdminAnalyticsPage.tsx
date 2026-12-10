import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { analyticsApi } from '../../../services/apiClient';
import { Sparkline } from '../../../components/Sparkline';
import { BarChart } from '../../../components/BarChart';
import { DonutChart } from '../../../components/DonutChart';

const ROLE_COLORS: Record<string, string> = {
  STUDENT: '#3b82f6',
  TEACHER: '#10b981',
  ADMIN: '#ef4444',
  INSTITUTE: '#8b5cf6',
  COMPANY: '#f59e0b',
};

export function AdminAnalyticsPage() {
  const { t } = useTranslation();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: () => analyticsApi.adminOverview(),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-28 bg-gray-100 rounded-2xl animate-pulse" />
          ))}
        </div>
        <div className="h-64 bg-gray-100 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
        {t('common.error')}
      </div>
    );
  }

  const { totals, usersByRole, trends, topCategories } = data;

  const roleData = Object.entries(usersByRole).map(([role, value]) => ({
    label: t(`admin.roles.${role}`, { defaultValue: role }),
    value,
    color: ROLE_COLORS[role] ?? '#9ca3af',
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {t('analytics.platformTitle', { defaultValue: 'Platform analytics' })}
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          {t('analytics.platformSubtitle', {
            defaultValue: 'Growth and usage across the whole platform.',
          })}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label={t('analytics.statUsers', { defaultValue: 'Total users' })} value={totals.users} icon="👥" />
        <StatCard label={t('analytics.statCourses', { defaultValue: 'Published courses' })} value={totals.courses} icon="📚" />
        <StatCard label={t('analytics.statEnrollments', { defaultValue: 'Enrollments' })} value={totals.enrollments} icon="🎓" />
        <StatCard label={t('analytics.statCertificates', { defaultValue: 'Certificates' })} value={totals.certificates} icon="🏆" />
        <StatCard label={t('analytics.statJobs', { defaultValue: 'Active jobs' })} value={totals.jobs} icon="💼" />
        <StatCard label={t('analytics.statApplications', { defaultValue: 'Applications' })} value={totals.applications} icon="📩" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-3">
            {t('analytics.newUsers30', { defaultValue: 'New users (30d)' })}
          </h2>
          <Sparkline data={trends.newUsers} height={70} color="#3b82f6" />
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-3">
            {t('analytics.enrollments30', { defaultValue: 'Enrollments (30d)' })}
          </h2>
          <Sparkline data={trends.enrollments} height={70} color="#10b981" />
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-3">
            {t('analytics.applications30', { defaultValue: 'Applications (30d)' })}
          </h2>
          <Sparkline data={trends.applications} height={70} color="#f59e0b" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">
            {t('analytics.usersByRole', { defaultValue: 'Users by role' })}
          </h2>
          <DonutChart
            data={roleData}
            centerLabel={t('analytics.users', { defaultValue: 'users' })}
          />
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">
            {t('analytics.topCategories', { defaultValue: 'Top categories' })}
          </h2>
          <BarChart
            data={topCategories.map((c) => ({
              label: c.name,
              value: c.courseCount,
            }))}
            valueSuffix={t('analytics.courses', { defaultValue: ' courses' })}
          />
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{label}</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">{value}</p>
        </div>
        <span className="text-2xl" aria-hidden="true">
          {icon}
        </span>
      </div>
    </div>
  );
}