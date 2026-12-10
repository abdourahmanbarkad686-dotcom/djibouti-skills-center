import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../../services/apiClient';
import { StatCard } from '../components/StatCard';
import { ActivityFeed } from '../components/ActivityFeed';

export function AdminDashboardPage() {
  const { t } = useTranslation();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => adminApi.dashboard(),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-2xl border border-gray-200 bg-white h-28 animate-pulse" />
          ))}
        </div>
        <div className="h-64 bg-gray-100 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
        {t('admin.dashboardPage.failedToLoad')}
      </div>
    );
  }

  const { metrics, recentActivity } = data;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('admin.dashboardPage.title')}</h1>
        <p className="mt-1 text-sm text-gray-600">{t('admin.dashboardPage.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label={t('admin.dashboardPage.totalUsers')} value={metrics.usersTotal} icon="👥" accent="blue" />
        <StatCard
          label={t('admin.dashboardPage.pendingCourses')}
          value={metrics.pendingCount}
          icon="⏳"
          accent={metrics.pendingCount > 0 ? 'yellow' : 'gray'}
          hint={metrics.pendingCount > 0 ? t('admin.dashboardPage.awaitingReview') : t('admin.dashboardPage.allCaughtUp')}
        />
        <StatCard label={t('admin.dashboardPage.enrollments')} value={metrics.enrollmentsTotal} icon="🎓" accent="green" />
        <StatCard label={t('admin.dashboardPage.certificates')} value={metrics.certificatesTotal} icon="🏆" accent="blue" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">{t('admin.dashboardPage.usersByRole')}</h2>
          <ul className="space-y-2">
            {Object.entries(metrics.usersByRole)
              .sort(([, a], [, b]) => b - a)
              .map(([role, count]) => (
                <li key={role} className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">{t(`admin.roles.${role}`)}</span>
                  <span className="font-medium text-gray-900">{count}</span>
                </li>
              ))}
          </ul>
        </div>

        <div className="lg:col-span-1 rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">{t('admin.dashboardPage.coursesByStatus')}</h2>
          <ul className="space-y-2">
            {Object.entries(metrics.coursesByStatus)
              .sort(([, a], [, b]) => b - a)
              .map(([status, count]) => (
                <li key={status} className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">{t(`admin.statuses.${status}`)}</span>
                  <span className="font-medium text-gray-900">{count}</span>
                </li>
              ))}
          </ul>
        </div>

        <div className="lg:col-span-1 rounded-2xl border border-yellow-200 bg-yellow-50 p-5 flex flex-col">
          <h2 className="text-base font-semibold text-yellow-900">{t('admin.dashboardPage.needsAttention')}</h2>
          <p className="mt-2 text-sm text-yellow-800 flex-1">
            {metrics.pendingCount > 0
              ? t('admin.dashboardPage.pendingMessage', { count: metrics.pendingCount })
              : t('admin.dashboardPage.noPending')}
          </p>
          {metrics.pendingCount > 0 && (
            <Link
              to="/admin/courses/pending"
              className="mt-4 inline-block self-start rounded-lg bg-yellow-600 px-4 py-2 text-sm font-medium text-white hover:bg-yellow-700"
            >
              {t('admin.dashboardPage.reviewPending')}
            </Link>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h2 className="text-base font-semibold text-gray-900">{t('admin.dashboardPage.recentActivity')}</h2>
        </div>
        <div className="px-6">
          <ActivityFeed entries={recentActivity} />
        </div>
      </div>
    </div>
  );
}