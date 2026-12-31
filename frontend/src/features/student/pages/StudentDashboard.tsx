import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { studentApi, notificationsApi } from '../../../services/apiClient';
import { useAuthStore } from '../../../store/authStore';
import { CourseProgressBar } from '../components/CourseProgressBar';

export function StudentDashboard() {
  const user = useAuthStore((s) => s.user);

  const { data: courses, isLoading } = useQuery({
    queryKey: ['my-courses'],
    queryFn: () => studentApi.myCourses(),
  });

  const { data: unread } = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: () => notificationsApi.unreadCount(),
    refetchInterval: 30_000,
  });

  const enrolledCount = courses?.length ?? 0;
  const completedCount = courses?.filter((c) => c.status === 'COMPLETED').length ?? 0;
  const inProgressCount = enrolledCount - completedCount;

  const resumeCourse = courses
    ?.filter((c) => c.status !== 'COMPLETED')
    .sort((a, b) => b.progress.percent - a.progress.percent)[0];

  const firstName = user?.fullName.split(' ')[0] ?? 'there';

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 text-white p-8 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-sm opacity-80">Welcome back</p>
            <h1 className="text-3xl md:text-4xl font-bold mt-1">{firstName} 👋</h1>
            <p className="mt-2 text-sm opacity-90">
              {enrolledCount === 0
                ? 'Ready to start your learning journey?'
                : completedCount === enrolledCount && enrolledCount > 0
                  ? 'You have completed all your courses — great work!'
                  : `You have ${inProgressCount} course${inProgressCount === 1 ? '' : 's'} in progress.`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/courses"
              className="rounded-lg bg-white/20 hover:bg-white/30 backdrop-blur px-4 py-2.5 text-sm font-medium border border-white/30 transition-colors"
            >
              📚 Browse courses
            </Link>
            <Link
              to="/jobs"
              className="rounded-lg bg-white text-blue-700 hover:bg-blue-50 px-4 py-2.5 text-sm font-medium transition-colors"
            >
              💼 Find jobs
            </Link>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="📖" label="Enrolled" value={enrolledCount} accent="blue" />
        <StatCard icon="✅" label="Completed" value={completedCount} accent="green" />
        <StatCard icon="⏳" label="In progress" value={inProgressCount} accent="yellow" />
        <StatCard icon="🔔" label="Unread notifications" value={unread?.count ?? 0} accent="purple" />
      </div>

      {/* Resume / empty / all done */}
      {isLoading ? (
        <div className="rounded-2xl border border-gray-200 bg-white h-40 animate-pulse" />
      ) : resumeCourse ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                📌 Continue where you left off
              </p>
              <h2 className="mt-1 text-lg font-bold text-gray-900 truncate">
                {resumeCourse.title}
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                {resumeCourse.instructor.fullName} ·{' '}
                {resumeCourse.progress.completedLessons}/{resumeCourse.progress.totalLessons} lessons
              </p>
              <div className="mt-3 max-w-md">
                <CourseProgressBar percent={resumeCourse.progress.percent} />
              </div>
            </div>
            <Link
              to={`/learn/${resumeCourse.slug}`}
              className="shrink-0 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm"
            >
              Resume learning →
            </Link>
          </div>
        </div>
      ) : enrolledCount === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-gray-300 bg-white p-12 text-center">
          <div className="text-5xl mb-3">🎯</div>
          <h2 className="text-xl font-bold text-gray-900">Start your first course</h2>
          <p className="mt-2 text-sm text-gray-600 max-w-md mx-auto">
            Browse our catalog and pick a topic that interests you. Every course is free.
          </p>
          <Link
            to="/courses"
            className="mt-5 inline-block rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Browse courses →
          </Link>
        </div>
      ) : (
        <div className="rounded-2xl border border-green-200 bg-green-50 p-8 text-center">
          <div className="text-5xl mb-3">🎉</div>
          <h2 className="text-xl font-bold text-green-900">
            You have completed all your courses!
          </h2>
          <p className="mt-2 text-sm text-green-700 max-w-md mx-auto">
            Explore the catalog to keep growing your skills — new courses are added regularly.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Link
              to="/courses"
              className="rounded-lg bg-green-600 px-5 py-2 text-sm font-medium text-white hover:bg-green-700"
            >
              Browse more
            </Link>
            <Link
              to="/certificates"
              className="rounded-lg border border-green-300 bg-white px-5 py-2 text-sm font-medium text-green-700 hover:bg-green-100"
            >
              View certificates
            </Link>
          </div>
        </div>
      )}

      {/* Courses list */}
      {enrolledCount > 0 && (
        <div className="rounded-2xl border border-gray-200 bg-white">
          <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
            <h2 className="text-base font-bold text-gray-900">Your courses</h2>
            <Link
              to="/my-courses"
              className="text-sm font-medium text-blue-600 hover:underline"
            >
              View all →
            </Link>
          </div>
          <ul className="divide-y divide-gray-100">
            {courses!.slice(0, 5).map((course) => {
              const isCompleted = course.status === 'COMPLETED';
              return (
                <li key={course.id} className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-gray-50">
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/learn/${course.slug}`}
                      className="block text-sm font-medium text-gray-900 hover:text-blue-600 truncate"
                    >
                      {course.title}
                    </Link>
                    <p className="mt-1 text-xs text-gray-500">
                      {course.progress.completedLessons}/{course.progress.totalLessons} lessons ·{' '}
                      {course.progress.percent.toFixed(0)}%
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isCompleted && (
                      <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700">
                        ✓ Completed
                      </span>
                    )}
                    <Link
                      to={`/learn/${course.slug}`}
                      className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                    >
                      {isCompleted ? 'Review' : 'Continue'}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: string;
  label: string;
  value: number;
  accent: 'blue' | 'green' | 'yellow' | 'purple';
}) {
  const cls = {
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    green: 'bg-green-50 text-green-700 border-green-200',
    yellow: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
  }[accent];

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 hover:shadow-md transition-shadow">
      <div className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border ${cls} text-xl mb-3`}>
        {icon}
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="mt-0.5 text-sm font-medium text-gray-600">{label}</p>
    </div>
  );
}