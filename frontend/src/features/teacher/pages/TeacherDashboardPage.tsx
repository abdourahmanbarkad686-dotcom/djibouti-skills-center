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

  const { data: courses, isLoading, isError } = useQuery({
    queryKey: ['teacher-courses'],
    queryFn: () => teacherApi.listCourses(),
  });

  async function handleSubmit(course: TeacherCourseListItem) {
    setError(null);
    setBusyId(course.id);
    try {
      await teacherApi.submitCourse(course.id);
      await queryClient.invalidateQueries({ queryKey: ['teacher-courses'] });
    } catch (err) {
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setError(err.response.data.error.message);
      } else {
        setError('Could not submit. Please try again.');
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
      } else {
        setError('Could not delete. Please try again.');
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

  if (isError) {
    return (
      <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
        Failed to load your courses. Please try again.
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Courses</h1>
          <p className="mt-1 text-sm text-gray-600">
            Create, edit, and publish your courses.
          </p>
        </div>
        <Link
          to="/teacher/courses/new"
          className="inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          + Create course
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {!courses || courses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <h2 className="text-lg font-semibold text-gray-900">No courses yet</h2>
          <p className="mt-1 text-sm text-gray-600">
            Create your first course and start sharing your knowledge.
          </p>
          <Link
            to="/teacher/courses/new"
            className="mt-4 inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            Create course
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {courses.map((course) => {
            const isEditable = course.status === 'DRAFT' || course.status === 'REJECTED';
            const canSubmit = isEditable;
            const canDelete = course.status === 'DRAFT';
            const busy = busyId === course.id;

            return (
              <div
                key={course.id}
                className="rounded-2xl border border-gray-200 bg-white p-5 flex flex-col md:flex-row md:items-center gap-4"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <CourseStatusBadge status={course.status} />
                    <span className="text-xs text-gray-500">{course.category.name}</span>
                    <span className="text-xs text-gray-400">•</span>
                    <span className="text-xs text-gray-500">
                      {LEVEL_LABEL[course.level]}
                    </span>
                    <span className="text-xs text-gray-400">•</span>
                    <span className="text-xs uppercase text-gray-500">{course.language}</span>
                  </div>

                  <h3 className="mt-2 text-base font-semibold text-gray-900 truncate">
                    {course.title}
                  </h3>
                  <p className="mt-1 text-sm text-gray-600 line-clamp-2">
                    {course.description}
                  </p>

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
                    <>
                      <Link
                        to={`/teacher/courses/${course.id}/edit`}
                        className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                      >
                        Edit
                      </Link>
                      <Link
                        to={`/teacher/courses/${course.id}/build`}
                        className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                      >
                        Build content
                      </Link>
                    </>
                  )}
                  {canSubmit && (
                    <button
                      onClick={() => handleSubmit(course)}
                      disabled={busy}
                      className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {busy ? 'Submitting...' : 'Submit for review'}
                    </button>
                  )}
                  {canDelete && (
                    <button
                      onClick={() => handleDelete(course)}
                      disabled={busy}
                      className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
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