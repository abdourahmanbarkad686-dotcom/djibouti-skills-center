import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { teacherApi } from '../../../services/apiClient';
import { CourseStatusBadge } from '../components/CourseStatusBadge';
import type { ApiError, TeacherCourseListItem } from '../../../types';
import axios from 'axios';

const LEVEL_LABEL: Record<string, string> = {
  BEGINNER: 'Beginner',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
};

export function TeacherDashboardPage() {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: courses, isLoading } = useQuery({
    queryKey: ['teacher-courses'],
    queryFn: () => teacherApi.listCourses(),
  });

  const totalCourses = courses?.length ?? 0;
  const publishedCount = courses?.filter((c) => c.status === 'PUBLISHED').length ?? 0;
  const pendingCount = courses?.filter((c) => c.status === 'PENDING_REVIEW').length ?? 0;
  const totalEnrollments = courses?.reduce((s, c) => s + c.enrollmentCount, 0) ?? 0;

  async function handleSubmit(course: TeacherCourseListItem) {
    setError(null);
    setBusyId(course.id);
    try {
      await teacherApi.submitCourse(course.id);
      await queryClient.invalidateQueries({ queryKey: ['teacher-courses'] });
    } catch (err) {
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setError(err.response.data.error.message);
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(course: TeacherCourseListItem) {
    if (!confirm(`Delete "${course.title}"? This cannot be undone.`)) return;
    setError(null);
    setBusyId(course.id);
    try {
      await teacherApi.deleteCourse(course.id);
      await queryClient.invalidateQueries({ queryKey: ['teacher-courses'] });
    } catch (err) {
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setError(err.response.data.error.message);
      }
    } finally {
      setBusyId(null);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl border border-gray-200 bg-white h-32 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="rounded-3xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-600 text-white p-8 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-sm opacity-80">Instructor dashboard</p>
            <h1 className="text-3xl md:text-4xl font-bold mt-1">Your teaching hub</h1>
            <p className="mt-2 text-sm opacity-90">
              Create courses, manage content, and inspire learners.
            </p>
          </div>
          <Link
            to="/teacher/courses/new"
            className="rounded-lg bg-white text-emerald-700 px-5 py-2.5 text-sm font-semibold hover:bg-emerald-50 transition-colors"
          >
            + Create new course
          </Link>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="📚" label="Total courses" value={totalCourses} accent="blue" />
        <StatCard icon="✅" label="Published" value={publishedCount} accent="green" />
        <StatCard icon="⏳" label="Pending review" value={pendingCount} accent="yellow" />
        <StatCard icon="🎓" label="Total enrollments" value={totalEnrollments} accent="purple" />
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/teacher/courses/new"
          className="group rounded-2xl border border-gray-200 bg-white p-5 hover:border-blue-300 hover:shadow-md transition-all"
        >
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 border border-blue-200 text-xl mb-3">
            ✏️
          </div>
          <p className="text-base font-semibold text-gray-900">New course</p>
          <p className="mt-1 text-sm text-gray-500">Share a new topic with learners</p>
        </Link>
        <Link
          to="/teacher/analytics"
          className="group rounded-2xl border border-gray-200 bg-white p-5 hover:border-blue-300 hover:shadow-md transition-all"
        >
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-purple-50 border border-purple-200 text-xl mb-3">
            📊
          </div>
          <p className="text-base font-semibold text-gray-900">Analytics</p>
          <p className="mt-1 text-sm text-gray-500">See how your courses perform</p>
        </Link>
        <Link
          to="/courses"
          className="group rounded-2xl border border-gray-200 bg-white p-5 hover:border-blue-300 hover:shadow-md transition-all"
        >
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 border border-emerald-200 text-xl mb-3">
            🌐
          </div>
          <p className="text-base font-semibold text-gray-900">Browse catalog</p>
          <p className="mt-1 text-sm text-gray-500">See what other teachers are building</p>
        </Link>
      </div>

      {/* Courses list */}
      {totalCourses === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-gray-300 bg-white p-12 text-center">
          <div className="text-5xl mb-3">🎓</div>
          <h2 className="text-xl font-bold text-gray-900">No courses yet</h2>
          <p className="mt-2 text-sm text-gray-600 max-w-md mx-auto">
            Create your first course and start sharing your knowledge with students in Djibouti.
          </p>
          <Link
            to="/teacher/courses/new"
            className="mt-5 inline-block rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Create your first course →
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {courses!.map((course) => {
            const isEditable = course.status === 'DRAFT' || course.status === 'REJECTED';
            const canSubmit = isEditable;
            const canDelete = course.status === 'DRAFT';
            const busy = busyId === course.id;

            return (
              <div
                key={course.id}
                className="rounded-2xl border border-gray-200 bg-white p-5 flex flex-col md:flex-row md:items-center gap-4 hover:shadow-sm transition-shadow"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <CourseStatusBadge status={course.status} />
                    <span className="text-xs text-gray-500">{course.category.name}</span>
                    <span className="text-xs text-gray-400">•</span>
                    <span className="text-xs text-gray-500">{LEVEL_LABEL[course.level]}</span>
                    <span className="text-xs text-gray-400">•</span>
                    <span className="text-xs uppercase text-gray-500">{course.language}</span>
                  </div>

                  <h3 className="mt-2 text-base font-semibold text-gray-900 truncate">
                    {course.title}
                  </h3>
                  <p className="mt-1 text-sm text-gray-600 line-clamp-2">{course.description}</p>

                  <div className="mt-2 flex items-center gap-4 text-xs text-gray-500">
                    <span>{course.moduleCount} modules</span>
                    <span>{course.enrollmentCount} enrolled</span>
                  </div>

                  {course.status === 'REJECTED' && course.rejectionReason && (
                    <div className="mt-3 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                      <strong>Rejected:</strong> {course.rejectionReason}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {isEditable && (
                    <Link
                      to={`/teacher/courses/${course.id}/edit`}
                      className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                    >
                      Edit
                    </Link>
                  )}
                  <Link
                    to={`/teacher/courses/${course.id}/build`}
                    className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                  >
                    {isEditable ? 'Build content' : 'Manage content'}
                  </Link>
                  {canSubmit && (
                    <button
                      onClick={() => handleSubmit(course)}
                      disabled={busy}
                      className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {busy ? 'Submitting...' : 'Submit for review'}
                    </button>
                  )}
                  {canDelete && (
                    <button
                      onClick={() => handleDelete(course)}
                      disabled={busy}
                      className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  )}
                  {course.status === 'PUBLISHED' && (
                    <Link
                      to={`/courses/${course.slug}`}
                      className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                    >
                      View public page
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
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