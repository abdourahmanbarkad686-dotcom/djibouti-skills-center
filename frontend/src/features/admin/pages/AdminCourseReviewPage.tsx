import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../../services/apiClient';
import { resolveMediaUrl } from '../../../utils/fileUtils';
import type { ApiError } from '../../../types';
import axios from 'axios';

const LESSON_ICON: Record<string, string> = { VIDEO: '▶', TEXT: '📄', PDF: '📕' };

export function AdminCourseReviewPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showReject, setShowReject] = useState(false);
  const [reason, setReason] = useState('');

  const { data: course, isLoading, isError } = useQuery({
    queryKey: ['admin-course', id],
    queryFn: () => adminApi.getCourse(id!),
    enabled: !!id,
  });

  async function handleApprove() {
    if (!course) return;
    if (!confirm(t('admin.courseReviewPage.confirmApprove', { title: course.title }))) return;
    setError(null);
    setBusy(true);
    try {
      await adminApi.approveCourse(course.id);
      await queryClient.invalidateQueries({ queryKey: ['admin-pending-courses'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['courses'] });
      navigate('/admin/courses/pending');
    } catch (err) {
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setError(err.response.data.error.message);
      } else {
        setError(t('admin.courseReviewPage.errorGeneric'));
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleReject() {
    if (!course) return;
    if (reason.trim().length < 10) {
      setError(t('admin.courseReviewPage.errorReasonTooShort'));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await adminApi.rejectCourse(course.id, reason.trim());
      await queryClient.invalidateQueries({ queryKey: ['admin-pending-courses'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      navigate('/admin/courses/pending');
    } catch (err) {
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setError(err.response.data.error.message);
      } else {
        setError(t('admin.courseReviewPage.errorGeneric'));
      }
    } finally {
      setBusy(false);
    }
  }

  if (isLoading) return <div className="h-96 bg-gray-100 rounded-2xl animate-pulse" />;

  if (isError || !course) {
    return (
      <div className="text-center py-16">
        <h1 className="text-2xl font-bold text-gray-900">{t('admin.courseReviewPage.notFound')}</h1>
        <Link to="/admin/courses/pending" className="mt-4 inline-block text-blue-600 hover:underline">
          {t('admin.courseReviewPage.backToPending')}
        </Link>
      </div>
    );
  }

  const canReview = course.status === 'PENDING_REVIEW';
  const totalLessons = course.modules.reduce((s, m) => s + m.lessons.length, 0);

  return (
    <div className="max-w-4xl">
      <Link to="/admin/courses/pending" className="text-sm text-blue-600 hover:underline">
        {t('admin.courseReviewPage.backToPending')}
      </Link>

      <div className="mt-4 mb-6">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
            course.status === 'PENDING_REVIEW' ? 'bg-yellow-100 text-yellow-800' :
            course.status === 'PUBLISHED' ? 'bg-green-100 text-green-800' :
            course.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
            'bg-gray-100 text-gray-700'
          }`}>
            {t(`admin.statuses.${course.status}`)}
          </span>
          <span className="text-xs text-gray-500">{course.category.name}</span>
          <span className="text-xs text-gray-400">·</span>
          <span className="text-xs text-gray-500">{t(`levels.${course.level}`)}</span>
          <span className="text-xs text-gray-400">·</span>
          <span className="text-xs uppercase text-gray-500">{course.language}</span>
        </div>
        <h1 className="text-2xl font-bold text-gray-900">{course.title}</h1>
        <p className="mt-1 text-sm text-gray-600">
          {t('admin.courseReviewPage.by')} <strong>{course.instructor.fullName}</strong> ({course.instructor.email})
          {' · '}
          {course.modules.length} {t('admin.pendingCoursesPage.modules')} · {totalLessons} {t('learning.lessonsComplete', { completed: totalLessons, total: totalLessons }).split(' ').slice(-1)}
        </p>
        <p className="mt-3 text-sm text-gray-700 whitespace-pre-line">{course.description}</p>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {canReview && (
        <div className="mb-6 rounded-2xl border border-yellow-200 bg-yellow-50 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-sm text-yellow-900">{t('admin.courseReviewPage.reviewBanner')}</p>
            <div className="flex gap-2">
              <button
                onClick={handleApprove}
                disabled={busy || showReject}
                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
              >
                {busy && !showReject ? t('admin.pendingCoursesPage.approving') : t('admin.courseReviewPage.approvePublish')}
              </button>
              <button
                onClick={() => setShowReject((v) => !v)}
                disabled={busy}
                className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-100 disabled:opacity-50"
              >
                {showReject ? t('admin.courseReviewPage.cancel') : t('admin.courseReviewPage.reject')}
              </button>
            </div>
          </div>

          {showReject && (
            <div className="mt-4 pt-4 border-t border-yellow-300">
              <label htmlFor="reason" className="block text-sm font-medium text-yellow-900 mb-1">
                {t('admin.courseReviewPage.reasonLabel')}
              </label>
              <textarea
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                placeholder={t('admin.courseReviewPage.reasonPlaceholder')}
                className="w-full rounded-lg border border-yellow-400 px-3 py-2 text-sm bg-white"
              />
              <div className="mt-2 flex justify-end">
                <button
                  onClick={handleReject}
                  disabled={busy}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {busy ? t('admin.courseReviewPage.rejecting') : t('admin.courseReviewPage.confirmRejection')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="space-y-3">
        {course.modules.map((m, mIdx) => (
          <div key={m.id} className="rounded-2xl border border-gray-200 bg-white">
            <div className="border-b border-gray-100 bg-gray-50 px-4 py-3">
              <p className="text-xs font-medium text-gray-500">
                {t('admin.courseReviewPage.module')} {mIdx + 1}
              </p>
              <h3 className="text-sm font-semibold text-gray-900">{m.title}</h3>
            </div>
            {m.lessons.length === 0 ? (
              <p className="px-4 py-4 text-sm text-gray-500">{t('admin.courseReviewPage.noLessons')}</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {m.lessons.map((l) => (
                  <li key={l.id} className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400">{LESSON_ICON[l.type]}</span>
                      <span className="text-sm font-medium text-gray-900">{l.title}</span>
                      <span className="text-xs text-gray-500 ms-auto">{l.type}</span>
                      {l.durationSeconds && (
                        <span className="text-xs text-gray-400">{Math.ceil(l.durationSeconds / 60)}m</span>
                      )}
                    </div>
                    {l.type === 'TEXT' && l.contentText && (
                      <p className="mt-2 ms-6 text-xs text-gray-600 line-clamp-3">{l.contentText}</p>
                    )}
                    {l.type !== 'TEXT' && l.contentUrl && (
                      <p className="mt-2 ms-6 text-xs text-gray-500 break-all">
                        <a
                          href={resolveMediaUrl(l.contentUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline"
                        >
                          {resolveMediaUrl(l.contentUrl)}
                        </a>
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}