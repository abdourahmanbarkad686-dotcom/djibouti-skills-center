import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { analyticsApi } from '../../../services/apiClient';


export function TeacherAnalyticsPage() {
  const { t } = useTranslation();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['teacher-analytics'],
    queryFn: () => analyticsApi.teacherOverview(),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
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

  const { totals, courses } = data;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {t('analytics.teacherTitle', { defaultValue: 'Analytics' })}
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          {t('analytics.teacherSubtitle', {
            defaultValue: 'How your courses are performing.',
          })}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label={t('analytics.statCourses', { defaultValue: 'Courses' })} value={totals.courses} accent="blue" />
        <StatCard label={t('analytics.statPublished', { defaultValue: 'Published' })} value={totals.published} accent="green" />
        <StatCard label={t('analytics.statEnrollments', { defaultValue: 'Enrollments' })} value={totals.enrollments} accent="blue" />
        <StatCard
          label={t('analytics.statCompletionRate', { defaultValue: 'Completion rate' })}
          value={`${totals.completionRate}%`}
          accent="yellow"
        />
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h2 className="text-base font-semibold text-gray-900">
            {t('analytics.yourCourses', { defaultValue: 'Your courses' })}
          </h2>
        </div>
        {courses.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-gray-500">
            {t('analytics.noCourses', { defaultValue: 'Create your first course to see analytics.' })}
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {courses.map((c) => (
              <li key={c.id} className="px-6 py-4">
                <div className="flex flex-col md:flex-row md:items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          c.status === 'PUBLISHED'
                            ? 'bg-green-100 text-green-800'
                            : c.status === 'PENDING_REVIEW'
                              ? 'bg-yellow-100 text-yellow-800'
                              : c.status === 'REJECTED'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {t(`admin.statuses.${c.status}`, { defaultValue: c.status })}
                      </span>
                      <span className="text-xs text-gray-500">
                        {t(`levels.${c.level}`)}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-gray-900">{c.title}</h3>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                      <span>
                        {c.enrollments}{' '}
                        {t('analytics.enrollments', { defaultValue: 'enrolled' })}
                      </span>
                      <span>
                        {c.completed}{' '}
                        {t('analytics.completed', { defaultValue: 'completed' })}
                      </span>
                      <span>{c.completionRate}%</span>
                      {c.reviewCount > 0 && (
                        <span>
                          ⭐ {c.averageRating.toFixed(1)} ({c.reviewCount})
                        </span>
                      )}
                    </div>
                  </div>
                  <Link
                    to={`/teacher/analytics/courses/${c.id}`}
                    className="shrink-0 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                  >
                    {t('analytics.viewDetails', { defaultValue: 'View details →' })}
                  </Link>
                </div>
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
  value: number | string;
  accent: 'blue' | 'green' | 'yellow';
}) {
  const cls = {
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    yellow: 'bg-yellow-50 text-yellow-700',
  }[accent];

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5">
      <div className={`inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg ${cls} text-lg font-bold px-2`}>
        {value}
      </div>
      <p className="mt-3 text-sm font-medium text-gray-700">{label}</p>
    </div>
  );
}