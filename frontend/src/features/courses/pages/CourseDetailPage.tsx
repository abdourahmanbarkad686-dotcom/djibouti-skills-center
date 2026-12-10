import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { courseApi } from '../../../services/apiClient';
import { useAuthStore } from '../../../store/authStore';
import type { ApiError } from '../../../types';
import axios from 'axios';
import { ReviewsSection } from '../../reviews/components/ReviewsSection';

const LESSON_ICON: Record<string, string> = {
  VIDEO: '▶',
  TEXT: '📄',
  PDF: '📕',
};

export function CourseDetailPage() {
  const { t } = useTranslation();
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [isEnrolling, setIsEnrolling] = useState(false);

  const { data: course, isLoading, isError } = useQuery({
    queryKey: ['course', slug],
    queryFn: () => courseApi.getBySlug(slug!),
    enabled: !!slug,
  });

  async function handleEnroll() {
    if (!course) return;

    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/courses/${slug}` } } });
      return;
    }
    if (user?.role !== 'STUDENT') {
      setEnrollError(t('course.notFound'));
      return;
    }

    setEnrollError(null);
    setIsEnrolling(true);
    try {
      await courseApi.enroll(course.id);
      await queryClient.invalidateQueries({ queryKey: ['course', slug] });
      await queryClient.invalidateQueries({ queryKey: ['my-courses'] });
      navigate(`/learn/${course.slug}`);
    } catch (err) {
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setEnrollError(err.response.data.error.message);
      } else {
        setEnrollError(t('common.error'));
      }
    } finally {
      setIsEnrolling(false);
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <div className="h-8 w-64 bg-gray-200 rounded animate-pulse mb-4" />
        <div className="h-64 bg-gray-100 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (isError || !course) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-gray-900">{t('course.notFound')}</h1>
        <Link to="/courses" className="mt-4 inline-block text-blue-600 hover:underline">
          {t('course.backToCatalog')}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Link to="/courses" className="text-sm text-blue-600 hover:underline">
        {t('course.backToCatalog')}
      </Link>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <span className="text-xs font-medium text-gray-500">
            {course.category.name}
          </span>
          <h1 className="mt-1 text-3xl font-bold text-gray-900">{course.title}</h1>

          {/* Rating + enrollment summary */}
          {course.reviewCount > 0 && (
            <div className="mt-2 flex items-center gap-2 text-sm text-gray-600">
              <span className="text-yellow-500 text-lg leading-none">★</span>
              <span className="font-medium text-gray-900">
                {course.averageRating.toFixed(1)}
              </span>
              <span className="text-gray-400">
                ·{' '}
                {course.reviewCount}{' '}
                {course.reviewCount === 1
                  ? t('reviews.reviewSingular', { defaultValue: 'review' })
                  : t('reviews.reviewPlural', { defaultValue: 'reviews' })}
              </span>
              <span className="text-gray-400">·</span>
              <span>
                {course.enrollmentCount}{' '}
                {t('course.students').toLowerCase()}
              </span>
            </div>
          )}

          <p className="mt-4 text-gray-700 whitespace-pre-line">{course.description}</p>

          {course.skills.length > 0 && (
            <div className="mt-6">
              <h2 className="text-sm font-medium text-gray-900">
                {t('course.skillsYouWillLearn')}
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {course.skills.map((skill) => (
                  <span
                    key={skill.id}
                    className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700"
                  >
                    {skill.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8">
            <h2 className="text-lg font-semibold text-gray-900">
              {t('course.curriculum')}
            </h2>
            <div className="mt-4 space-y-4">
              {course.modules.map((module, mIndex) => (
                <div key={module.id} className="rounded-xl border border-gray-200 bg-white">
                  <div className="border-b border-gray-100 px-4 py-3">
                    <h3 className="text-sm font-medium text-gray-900">
                      Module {mIndex + 1}: {module.title}
                    </h3>
                  </div>
                  <ul className="divide-y divide-gray-100">
                    {module.lessons.map((lesson) => (
                      <li key={lesson.id} className="flex items-center gap-3 px-4 py-3">
                        <span className="text-gray-400 text-sm">
                          {LESSON_ICON[lesson.type]}
                        </span>
                        <span className="text-sm text-gray-700">{lesson.title}</span>
                        {lesson.isPreview && (
                          <span className="ms-auto rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                            {t('course.preview')}
                          </span>
                        )}
                        {lesson.durationSeconds && !lesson.isPreview && (
                          <span className="ms-auto text-xs text-gray-400">
                            {t('course.minutes', {
                              count: Math.ceil(lesson.durationSeconds / 60),
                            })}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="lg:col-span-1">
          <div className="sticky top-8 rounded-2xl border border-gray-200 bg-white overflow-hidden">
            <div className="aspect-video bg-gray-100">
              {course.thumbnailUrl ? (
                <img
                  src={course.thumbnailUrl}
                  alt={course.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
                  {t('course.preview')}
                </div>
              )}
            </div>

            <div className="p-5">
              <p className="text-2xl font-bold text-gray-900">{t('course.free')}</p>

              {enrollError && (
                <div className="mt-3 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {enrollError}
                </div>
              )}

              {course.isEnrolled ? (
                <Link
                  to={`/learn/${course.slug}`}
                  className="mt-4 block w-full rounded-lg bg-green-600 px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-green-700"
                >
                  {t('course.continueLearning')}
                </Link>
              ) : (
                <button
                  onClick={handleEnroll}
                  disabled={isEnrolling}
                  className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isEnrolling ? t('common.loading') : t('course.enroll')}
                </button>
              )}

              <dl className="mt-6 space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-gray-500">{t('course.level')}</dt>
                  <dd className="font-medium text-gray-900">
                    {t(`levels.${course.level}`)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">{t('course.language')}</dt>
                  <dd className="font-medium text-gray-900 uppercase">
                    {course.language}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">{t('course.students')}</dt>
                  <dd className="font-medium text-gray-900">{course.enrollmentCount}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">{t('course.instructor')}</dt>
                  <dd className="font-medium text-gray-900">
                    {course.instructor.fullName}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </aside>
      </div>

      <ReviewsSection
        courseId={course.id}
        averageRating={course.averageRating}
        reviewCount={course.reviewCount}
        canReview={course.isEnrolled && user?.role === 'STUDENT'}
        myReview={course.myReview}
      />
    </div>
  );
}