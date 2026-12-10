import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { CourseListItem } from '../../../types';

const LEVEL_COLOR: Record<string, string> = {
  BEGINNER: 'bg-green-100 text-green-700',
  INTERMEDIATE: 'bg-yellow-100 text-yellow-700',
  ADVANCED: 'bg-red-100 text-red-700',
};

export function CourseCard({ course }: { course: CourseListItem }) {
  const { t } = useTranslation();

  return (
    <Link
      to={`/courses/${course.slug}`}
      className="group flex flex-col rounded-2xl border border-gray-200 bg-white overflow-hidden hover:shadow-md transition-shadow"
    >
      <div className="aspect-video bg-gray-100 overflow-hidden">
        {course.thumbnailUrl ? (
          <img
            src={course.thumbnailUrl}
            alt={course.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
            {t('course.preview')}
          </div>
        )}
      </div>

              <div className="flex items-center gap-2 mb-2 flex-wrap">
          <span className="text-xs font-medium text-gray-500">
            {course.category.name}
          </span>
          <span
            className={`text-xs font-medium px-2 py-0.5 rounded-full ${LEVEL_COLOR[course.level]}`}
          >
            {t(`levels.${course.level}`)}
          </span>
          {course.reviewCount > 0 && (
            <span className="inline-flex items-center gap-1 text-xs text-gray-600">
              <span className="text-yellow-500">★</span>
              <span className="font-medium">{course.averageRating.toFixed(1)}</span>
              <span className="text-gray-400">({course.reviewCount})</span>
            </span>
          )}
        </div>

        <h3 className="text-base font-semibold text-gray-900 line-clamp-2 group-hover:text-blue-600">
          {course.title}
        </h3>

        <p className="mt-2 text-sm text-gray-600 line-clamp-2 flex-1">
          {course.description}
        </p>

        <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
          <span className="truncate">{course.instructor.fullName}</span>
          <span>{t('catalog.enrolled', { count: course.enrollmentCount })}</span>
        </div>
      
    </Link>
  );
}