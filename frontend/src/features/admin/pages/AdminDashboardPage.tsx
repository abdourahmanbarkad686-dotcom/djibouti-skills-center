import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../../services/apiClient';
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
        <div className="h-44 bg-gray-100 rounded-3xl animate-pulse" />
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
      {/* Hero */}
      <div className="rounded-3xl bg-gradient-to-br from-indigo-600 via-purple-600 to-fuchsia-600 text-white p-8 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-sm opacity-80">Admin control center</p>
            <h1 className="text-3xl md:text-4xl font-bold mt-1">
              {t('admin.dashboardPage.title')}
            </h1>
            <p className="mt-2 text-sm opacity-90 max-w-xl">
              {t('admin.dashboardPage.subtitle')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {metrics.pendingCount > 0 && (
              <Link
                to="/admin/courses/pending"
                className="rounded-lg bg-white text-purple-700 hover:bg-purple-50 px-4 py-2.5 text-sm font-semibold transition-colors shadow-sm"
              >
                ⏳ Review pending ({metrics.pendingCount})
              </Link>
            )}
            <Link
              to="/admin/analytics"
              className="rounded-lg bg-white/20 hover:bg-white/30 backdrop-blur px-4 py-2.5 text-sm font-medium border border-white/30 transition-colors"
            >
              📊 Analytics
            </Link>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon="👥"
          label={t('admin.dashboardPage.totalUsers')}
          value={metrics.usersTotal}
          accent="blue"
        />
        <StatCard
          icon="⏳"
          label={t('admin.dashboardPage.pendingCourses')}
          value={metrics.pendingCount}
          accent={metrics.pendingCount > 0 ? 'yellow' : 'green'}
          hint={
            metrics.pendingCount > 0
              ? t('admin.dashboardPage.awaitingReview')
              : t('admin.dashboardPage.allCaughtUp')
          }
        />
        <StatCard
          icon="🎓"
          label={t('admin.dashboardPage.enrollments')}
          value={metrics.enrollmentsTotal}
          accent="green"
        />
        <StatCard
          icon="🏆"
          label={t('admin.dashboardPage.certificates')}
          value={metrics.certificatesTotal}
          accent="purple"
        />
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <QuickAction
          to="/admin/courses/pending"
          icon="✅"
          accent="yellow"
          title="Review courses"
          subtitle="Approve or reject pending submissions"
        />
        <QuickAction
          to="/admin/users"
          icon="👤"
          accent="blue"
          title="Manage users"
          subtitle="Browse, search, and moderate accounts"
        />
        <QuickAction
          to="/admin/categories"
          icon="🏷️"
          accent="purple"
          title="Categories & skills"
          subtitle="Organize the course catalog"
        />
        <QuickAction
          to="/admin/companies"
          icon="🏢"
          accent="green"
          title="Companies"
          subtitle="Verify and manage employer accounts"
        />
      </div>

      {/* Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">
            {t('admin.dashboardPage.usersByRole')}
          </h2>
          <ul className="space-y-2.5">
            {Object.entries(metrics.usersByRole)
              .sort(([, a], [, b]) => b - a)
              .map(([role, count]) => {
                const total = metrics.usersTotal || 1;
                const pct = Math.round((count / total) * 100);
                return (
                  <li key={role}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-gray-700 font-medium">
                        {t(`admin.roles.${role}`)}
                      </span>
                      <span className="text-gray-900 font-semibold tabular-nums">
                        {count}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
          </ul>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="text-base font-semibold text-gray-900 mb-4">
            {t('admin.dashboardPage.coursesByStatus')}
          </h2>
          <ul className="space-y-2">
            {Object.entries(metrics.coursesByStatus)
              .sort(([, a], [, b]) => b - a)
              .map(([status, count]) => {
                const color = statusColor(status);
                return (
                  <li key={status} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-gray-700">
                      <span className={`h-2 w-2 rounded-full ${color}`} />
                      {t(`admin.statuses.${status}`)}
                    </span>
                    <span className="font-semibold text-gray-900 tabular-nums">
                      {count}
                    </span>
                  </li>
                );
              })}
          </ul>
        </div>

        <div
          className={`rounded-2xl p-5 flex flex-col ${
            metrics.pendingCount > 0
              ? 'border border-yellow-200 bg-yellow-50'
              : 'border border-green-200 bg-green-50'
          }`}
        >
          <h2
            className={`text-base font-semibold ${
              metrics.pendingCount > 0 ? 'text-yellow-900' : 'text-green-900'
            }`}
          >
            {t('admin.dashboardPage.needsAttention')}
          </h2>
          <p
            className={`mt-2 text-sm flex-1 ${
              metrics.pendingCount > 0 ? 'text-yellow-800' : 'text-green-800'
            }`}
          >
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

      {/* Recent activity */}
      <div className="rounded-2xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h2 className="text-base font-semibold text-gray-900">
            {t('admin.dashboardPage.recentActivity')}
          </h2>
          <Link
            to="/admin/audit-log"
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            View all →
          </Link>
        </div>
        <div className="px-6">
          <ActivityFeed entries={recentActivity} />
        </div>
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
  hint,
}: {
  icon: string;
  label: string;
  value: number;
  accent: 'blue' | 'green' | 'yellow' | 'purple';
  hint?: string;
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
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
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

function statusColor(status: string): string {
  switch (status) {
    case 'PUBLISHED':
    case 'APPROVED':
      return 'bg-green-500';
    case 'PENDING_REVIEW':
      return 'bg-yellow-500';
    case 'REJECTED':
      return 'bg-red-500';
    case 'DRAFT':
      return 'bg-gray-400';
    case 'ARCHIVED':
      return 'bg-slate-400';
    default:
      return 'bg-gray-400';
  }
}