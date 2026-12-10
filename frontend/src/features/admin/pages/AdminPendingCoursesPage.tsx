import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../../services/apiClient';
import type { ApiError } from '../../../types';
import axios from 'axios';

function useRelativeTime() {
  const { t } = useTranslation();
  return (iso: string): string => {
    const ms = Date.now() - new Date(iso).getTime();
    const hours = Math.floor(ms / (1000 * 60 * 60));
    if (hours < 1) return t('admin.dashboardPage.justNow');
    if (hours < 24) return t('admin.dashboardPage.hoursAgo', { count: hours });
    return t('admin.dashboardPage.daysAgo', { count: Math.floor(hours / 24) });
  };
}

export function AdminPendingCoursesPage() {
  const { t } = useTranslation();
  const formatRelative = useRelativeTime();
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-pending-courses'],
    queryFn: () => adminApi.listPendingCourses(),
  });

  async function handleApprove(courseId: string, title: string) {
    if (!confirm(t('admin.pendingCoursesPage.confirmApprove', { title }))) return;
    setError(null);
    setBusyId(courseId);
    try {
      await adminApi.approveCourse(courseId);
      await queryClient.invalidateQueries({ queryKey: ['admin-pending-courses'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['courses'] });
    } catch (err) {
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setError(err.response.data.error.message);
      } else {
        setError(t('admin.pendingCoursesPage.errorGeneric'));
      }
    } finally {
      setBusyId(null);
    }
  }

  async function submitReject(courseId: string) {
    if (rejectReason.trim().length < 10) {
      setError(t('admin.pendingCoursesPage.errorReasonTooShort'));
      return;
    }
    setError(null);
    setBusyId(courseId);
    try {
      await adminApi.rejectCourse(courseId, rejectReason.trim());
      await queryClient.invalidateQueries({ queryKey: ['admin-pending-courses'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setRejectingId(null);
      setRejectReason('');
    } catch (err) {
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setError(err.response.data.error.message);
      } else {
        setError(t('admin.pendingCoursesPage.errorGeneric'));
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {t('admin.pendingCoursesPage.title')}
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          {t('admin.pendingCoursesPage.subtitle')}
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-gray-200 bg-white h-40 animate-pulse"
            />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {t('admin.pendingCoursesPage.failedToLoad')}
        </div>
      )}

      {data && data.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <h2 className="text-lg font-semibold text-gray-900">
            {t('admin.pendingCoursesPage.allCaughtUp')}
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            {t('admin.pendingCoursesPage.noPending')}
          </p>
        </div>
      )}

      {data && data.length > 0 && (
        <div className="space-y-3">
          {data.map((course) => {
            const busy = busyId === course.id;
            const showRejectForm = rejectingId === course.id;

            return (
              <div
                key={course.id}
                className="rounded-2xl border border-gray-200 bg-white p-5"
              >
                <div className="flex flex-col md:flex-row md:items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="rounded-full bg-yellow-100 text-yellow-800 px-2 py-0.5 text-xs font-medium">
                        {t('admin.pendingCoursesPage.pendingBadge')}
                      </span>
                      <span className="text-xs text-gray-500">
                        {course.category.name}
                      </span>
                      <span className="text-xs text-gray-400">·</span>
                      <span className="text-xs text-gray-500">
                        {t(`levels.${course.level}`)}
                      </span>
                      <span className="text-xs text-gray-400">·</span>
                      <span className="text-xs uppercase text-gray-500">
                        {course.language}
                      </span>
                    </div>

                    <h3 className="text-lg font-semibold text-gray-900">
                      {course.title}
                    </h3>
                    <p className="mt-1 text-sm text-gray-600 line-clamp-2">
                      {course.description}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                      <span>
                        {t('admin.pendingCoursesPage.by')}{' '}
                        <strong className="text-gray-700">
                          {course.instructor.fullName}
                        </strong>
                      </span>
                      <span>·</span>
                      <span>
                        {course.moduleCount} {t('admin.pendingCoursesPage.modules')}
                      </span>
                      <span>·</span>
                      <span>
                        {t('admin.pendingCoursesPage.submittedAgo', {
                          time: formatRelative(course.updatedAt),
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap md:flex-col gap-2 md:w-40 shrink-0">
                    <Link
                      to={`/admin/courses/${course.id}`}
                      className="flex-1 md:flex-none text-center rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                    >
                      {t('admin.pendingCoursesPage.reviewContent')}
                    </Link>
                    <button
                      onClick={() => handleApprove(course.id, course.title)}
                      disabled={busy || showRejectForm}
                      className="flex-1 md:flex-none rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
                    >
                      {busy && !showRejectForm
                        ? t('admin.pendingCoursesPage.approving')
                        : t('admin.pendingCoursesPage.approve')}
                    </button>
                    <button
                      onClick={() => {
                        setRejectingId(showRejectForm ? null : course.id);
                        setRejectReason('');
                      }}
                      disabled={busy}
                      className="flex-1 md:flex-none rounded-lg border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      {showRejectForm
                        ? t('admin.pendingCoursesPage.cancel')
                        : t('admin.pendingCoursesPage.reject')}
                    </button>
                  </div>
                </div>

                {showRejectForm && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <label
                      htmlFor={`reject-${course.id}`}
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      {t('admin.pendingCoursesPage.rejectReasonLabel')}
                    </label>
                    <textarea
                      id={`reject-${course.id}`}
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      rows={3}
                      placeholder={t('admin.pendingCoursesPage.rejectReasonPlaceholder')}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <div className="mt-2 flex justify-end gap-2">
                      <button
                        onClick={() => {
                          setRejectingId(null);
                          setRejectReason('');
                        }}
                        disabled={busy}
                        className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                      >
                        {t('admin.pendingCoursesPage.cancel')}
                      </button>
                      <button
                        onClick={() => submitReject(course.id)}
                        disabled={busy}
                        className="rounded-lg bg-red-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        {busy
                          ? t('admin.pendingCoursesPage.rejecting')
                          : t('admin.pendingCoursesPage.confirmRejection')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}