import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { studentApi } from '../../../services/apiClient';
import { CourseProgressBar } from '../components/CourseProgressBar';

export function MyCoursesPage() {
  const { t } = useTranslation();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['my-courses'],
    queryFn: () => studentApi.myCourses(),
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-gray-200 bg-white h-64 animate-pulse"
          />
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
      <div className="text-center py-16">
        <div className="mx-auto max-w-md">
          <h1 className="text-2xl font-bold text-gray-900">{t('myCourses.noCourses')}</h1>
          <p className="mt-2 text-sm text-gray-600">{t('myCourses.noCoursesDesc')}</p>
          <Link
            to="/courses"
            className="mt-6 inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            {t('dashboard.browseCourses')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('myCourses.title')}</h1>
        <p className="mt-1 text-sm text-gray-600">
          {t('myCourses.subtitle', { count: data.length })}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {data.map((course) => {
          const hasProgress = course.progress.percent > 0;
          const isCompleted = course.status === 'COMPLETED';

          return (
            <div
              key={course.id}
              className="flex flex-col rounded-2xl border border-gray-200 bg-white overflow-hidden hover:shadow-md transition-shadow"
            >
              <div className="aspect-video bg-gray-100 overflow-hidden">
                {course.thumbnailUrl ? (
                  <img
                    src={course.thumbnailUrl}
                    alt={course.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
                    {t('course.preview')}
                  </div>
                )}
              </div>

              <div className="flex-1 p-4 flex flex-col">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-medium text-gray-500">
                    {course.category.name}
                  </span>
                  <span className="text-xs font-medium text-gray-400">-</span>
                  <span className="text-xs font-medium text-gray-500">
                    {t(`levels.${course.level}`)}
                  </span>
                </div>

                <h3 className="text-base font-semibold text-gray-900 line-clamp-2">
                  {course.title}
                </h3>

                <p className="mt-1 text-xs text-gray-500">
                  {course.instructor.fullName}
                </p>

                <div className="mt-4 flex-1" />

                <CourseProgressBar percent={course.progress.percent} />

                <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
                  <span>
                    {t('dashboard.lessons', {
                      completed: course.progress.completedLessons,
                      total: course.progress.totalLessons,
                    })}
                  </span>
                  {isCompleted && (
                    <span className="rounded-full bg-green-100 px-2 py-0.5 font-medium text-green-700">
                      {t('myCourses.completed')}
                    </span>
                  )}
                </div>

                <Link
                  to={`/learn/${course.slug}`}
                  className="mt-4 block w-full rounded-lg bg-blue-600 px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-blue-700"
                >
                  {isCompleted
                    ? t('myCourses.reviewCourse')
                    : hasProgress
                      ? t('myCourses.continueLearning')
                      : t('myCourses.startCourse')}
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}