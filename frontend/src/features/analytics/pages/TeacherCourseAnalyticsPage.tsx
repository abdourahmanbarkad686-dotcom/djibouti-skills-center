import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { analyticsApi } from '../../../services/apiClient';
import { Sparkline } from '../../../components/Sparkline';

function formatDate(iso: string, locale: string): string {
  return new Date(iso).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function TeacherCourseAnalyticsPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams<{ id: string }>();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['teacher-course-analytics', id],
    queryFn: () => analyticsApi.teacherCourse(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return <div className="h-96 bg-gray-100 rounded-2xl animate-pulse" />;
  }

  if (isError || !data) {
    return (
      <div className="text-center py-16">
        <h1 className="text-2xl font-bold text-gray-900">{t('course.notFound')}</h1>
        <Link
          to="/teacher/analytics"
          className="mt-4 inline-block text-blue-600 hover:underline"
        >
          {t('analytics.back', { defaultValue: '← Back to analytics' })}
        </Link>
      </div>
    );
  }

  const { course, summary, enrollmentTrend, lessonStats, recentEnrollments } = data;

  return (
    <div className="max-w-5xl">
      <Link
        to="/teacher/analytics"
        className="text-sm text-blue-600 hover:underline"
      >
        {t('analytics.back', { defaultValue: '← Back to analytics' })}
      </Link>

      <div className="mt-4 mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{course.title}</h1>
        <p className="mt-1 text-sm text-gray-600">
          {t(`levels.${course.level}`)} ·{' '}
          {t(`admin.statuses.${course.status}`, { defaultValue: course.status })}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label={t('analytics.statEnrollments', { defaultValue: 'Enrollments' })} value={summary.enrollments} />
        <StatCard label={t('analytics.statCompleted', { defaultValue: 'Completed' })} value={summary.completed} />
        <StatCard label={t('analytics.statCompletionRate', { defaultValue: 'Completion rate' })} value={`${summary.completionRate}%`} />
        <StatCard
          label={t('analytics.statRating', { defaultValue: 'Avg rating' })}
          value={summary.reviewCount > 0 ? `⭐ ${summary.averageRating.toFixed(1)} (${summary.reviewCount})` : '—'}
        />
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 mb-8">
        <h2 className="text-base font-semibold text-gray-900 mb-3">
          {t('analytics.enrollmentsLast30', {
            defaultValue: 'Enrollments (last 30 days)',
          })}
        </h2>
        <Sparkline data={enrollmentTrend} height={100} />
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 mb-8">
        <h2 className="text-base font-semibold text-gray-900 mb-1">
          {t('analytics.lessonDropoff', {
            defaultValue: 'Lesson completion',
          })}
        </h2>
        <p className="text-xs text-gray-500 mb-4">
          {t('analytics.lessonDropoffHint', {
            defaultValue: 'Percentage of enrolled students who completed each lesson.',
          })}
        </p>
        {lessonStats.length === 0 ? (
          <p className="text-sm text-gray-500">
            {t('analytics.noLessons', { defaultValue: 'No lessons yet.' })}
          </p>
        ) : (
          <ul className="space-y-3">
            {lessonStats.map((l) => (
              <li key={l.id}>
                <div className="flex items-center justify-between mb-1 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 truncate">{l.title}</p>
                    <p className="text-xs text-gray-500">
                      Module {l.modulePosition + 1}: {l.moduleTitle}
                    </p>
                  </div>
                  <span className="shrink-0 ms-3 text-sm text-gray-700">
                    {l.completions} / {summary.enrollments} · <strong>{l.completionRate}%</strong>
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      l.completionRate >= 70
                        ? 'bg-green-500'
                        : l.completionRate >= 40
                          ? 'bg-yellow-500'
                          : 'bg-red-500'
                    }`}
                    style={{ width: `${l.completionRate}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5">
        <h2 className="text-base font-semibold text-gray-900 mb-4">
          {t('analytics.recentEnrollments', { defaultValue: 'Recent enrollments' })}
        </h2>
        {recentEnrollments.length === 0 ? (
          <p className="text-sm text-gray-500">
            {t('analytics.noEnrollments', { defaultValue: 'No enrollments yet.' })}
          </p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {recentEnrollments.map((e) => (
              <li key={e.userId} className="flex items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 shrink-0 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-medium">
                    {e.fullName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {e.fullName}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatDate(e.enrolledAt, i18n.language)}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                    e.status === 'COMPLETED'
                      ? 'bg-green-100 text-green-800'
                      : e.status === 'ACTIVE'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {t(`analytics.enrollment_${e.status}`, { defaultValue: e.status })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5">
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="mt-1 text-sm font-medium text-gray-700">{label}</p>
    </div>
  );
}