import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { studentApi } from '../../../services/apiClient';
import { useAuthStore } from '../../../store/authStore';
import { CourseProgressBar } from '../components/CourseProgressBar';

export function StudentDashboard() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);

  const { data: courses, isLoading } = useQuery({
    queryKey: ['my-courses'],
    queryFn: () => studentApi.myCourses(),
  });

  const enrolledCount = courses?.length ?? 0;
  const completedCount = courses?.filter((c) => c.status === 'COMPLETED').length ?? 0;

  const resumeCourse = courses
    ?.filter((c) => c.status !== 'COMPLETED')
    .sort((a, b) => b.progress.percent - a.progress.percent)[0];

  const firstName = user?.fullName.split(' ')[0] ?? '';

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {t('dashboard.welcomeBack', { name: firstName })}
        </h1>
        <p className="mt-1 text-sm text-gray-600">{t('dashboard.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label={t('dashboard.enrolledCourses')} value={enrolledCount} accent="blue" />
        <StatCard label={t('dashboard.completed')} value={completedCount} accent="green" />
        <StatCard
          label={t('dashboard.inProgress')}
          value={enrolledCount - completedCount}
          accent="yellow"
        />
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-gray-200 bg-white h-40 animate-pulse" />
      ) : resumeCourse ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-blue-600">
                {t('dashboard.continueWhereYouLeft')}
              </p>
              <h2 className="mt-1 text-lg font-semibold text-gray-900 truncate">
                {resumeCourse.title}
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                {resumeCourse.instructor.fullName} -{' '}
                {t('dashboard.lessons', {
                  completed: resumeCourse.progress.completedLessons,
                  total: resumeCourse.progress.totalLessons,
                })}
              </p>
            </div>
            <Link
              to={`/learn/${resumeCourse.slug}`}
              className="shrink-0 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              {t('dashboard.resumeLearning')}
            </Link>
          </div>
          <div className="mt-4">
            <CourseProgressBar percent={resumeCourse.progress.percent} />
          </div>
        </div>
      ) : enrolledCount === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">
          <h2 className="text-lg font-semibold text-gray-900">
            {t('dashboard.startFirstCourse')}
          </h2>
          <p className="mt-1 text-sm text-gray-600">{t('dashboard.startFirstCourseDesc')}</p>
          <Link
            to="/courses"
            className="mt-4 inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            {t('dashboard.browseCourses')}
          </Link>
        </div>
      ) : (
        <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center">
          <h2 className="text-lg font-semibold text-green-900">
            {t('dashboard.completedAll')}
          </h2>
          <p className="mt-1 text-sm text-green-700">{t('dashboard.completedAllDesc')}</p>
        </div>
      )}

      {enrolledCount > 0 && (
        <div className="rounded-2xl border border-gray-200 bg-white">
          <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
            <h2 className="text-base font-semibold text-gray-900">
              {t('dashboard.yourCourses')}
            </h2>
            <Link
              to="/my-courses"
              className="text-sm font-medium text-blue-600 hover:underline"
            >
              {t('dashboard.viewAll')}
            </Link>
          </div>
          <ul className="divide-y divide-gray-100">
            {courses!.slice(0, 3).map((course) => (
              <li key={course.id} className="flex items-center justify-between gap-4 px-6 py-4">
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/learn/${course.slug}`}
                    className="block text-sm font-medium text-gray-900 hover:text-blue-600 truncate"
                  >
                    {course.title}
                  </Link>
                  <p className="mt-1 text-xs text-gray-500">
                    {t('dashboard.lessons', {
                      completed: course.progress.completedLessons,
                      total: course.progress.totalLessons,
                    })}{' '}
                    - {course.progress.percent.toFixed(0)}%
                  </p>
                </div>
                <Link
                  to={`/learn/${course.slug}`}
                  className="shrink-0 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                >
                  {t('dashboard.continue')}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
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
  const accentClass = {
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    yellow: 'bg-yellow-50 text-yellow-700',
  }[accent];

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5">
      <div
        className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${accentClass} text-lg font-bold`}
      >
        {value}
      </div>
      <p className="mt-3 text-sm font-medium text-gray-700">{label}</p>
    </div>
  );
}