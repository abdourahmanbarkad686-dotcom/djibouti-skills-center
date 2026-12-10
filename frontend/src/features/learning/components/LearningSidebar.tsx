import { Link, useParams } from 'react-router-dom';
import type { LearningModule, LearningProgress } from '../../../types';

const LESSON_ICON: Record<string, string> = {
  VIDEO: 'â–¶',
  TEXT: 'ðŸ“„',
  PDF: 'ðŸ“•',
};

interface LearningSidebarProps {
  courseSlug: string;
  modules: LearningModule[];
  progress: LearningProgress;
}

export function LearningSidebar({ courseSlug, modules, progress }: LearningSidebarProps) {
  const { lessonId } = useParams<{ lessonId: string }>();

  return (
    <aside className="flex flex-col gap-4">
      {/* Progress */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-gray-500">Course progress</span>
          <span className="text-xs font-semibold text-gray-900">
            {progress.percent.toFixed(0)}%
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-blue-600 transition-all duration-500"
            style={{ width: `${progress.percent}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-gray-500">
          {progress.completedLessons} of {progress.totalLessons} lessons complete
        </p>
      </div>

      {/* Modules list */}
      <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
        {modules.map((module, mIdx) => (
          <div key={module.id} className={mIdx > 0 ? 'border-t border-gray-100' : ''}>
            <div className="px-4 py-2.5 bg-gray-50">
              <p className="text-xs font-medium text-gray-500">Module {mIdx + 1}</p>
              <p className="text-sm font-semibold text-gray-900 mt-0.5">{module.title}</p>
            </div>
            <ul>
              {module.lessons.map((lesson) => {
                const isActive = lesson.id === lessonId;
                return (
                  <li key={lesson.id}>
                    <Link
                      to={`/learn/${courseSlug}/${lesson.id}`}
                      className={`flex items-center gap-2 px-4 py-2.5 text-sm transition-colors ${
                        isActive
                          ? 'bg-blue-50 text-blue-700 font-medium border-s-4 border-blue-600 ps-3'
                          : 'text-gray-700 hover:bg-gray-50 border-s-4 border-transparent ps-3'
                      }`}
                    >
                      <span className="shrink-0 w-4 text-xs">
                        {lesson.isCompleted ? (
                          <span className="text-green-600">âœ“</span>
                        ) : (
                          <span className="text-gray-400">{LESSON_ICON[lesson.type]}</span>
                        )}
                      </span>
                      <span className="flex-1 truncate">{lesson.title}</span>
                      {lesson.durationSeconds && (
                        <span className="text-xs text-gray-400 shrink-0">
                          {Math.ceil(lesson.durationSeconds / 60)}m
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </aside>
  );
}