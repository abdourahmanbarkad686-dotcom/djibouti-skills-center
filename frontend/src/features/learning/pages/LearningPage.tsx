import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { courseApi, learningApi } from '../../../services/apiClient';
import { LearningSidebar } from '../components/LearningSidebar';
import { LessonContent } from '../components/LessonContent';
import { QuizPlayer } from '../components/QuizPlayer';
import { getYouTubeId } from '../../../utils/fileUtils';
import type { ApiError } from '../../../types';
import axios from 'axios';

// Auto-completion thresholds
const TEXT_MIN_SECONDS = 15;
const PDF_MIN_SECONDS = 30;
const YOUTUBE_DEFAULT_SECONDS = 60; // fallback when durationSeconds isn't set

export function LearningPage() {
  const { courseSlug, lessonId } = useParams<{
    courseSlug: string;
    lessonId?: string;
  }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [showOutline, setShowOutline] = useState(false);
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [secondsOnPage, setSecondsOnPage] = useState(0);
  const markingRef = useRef(false);

  // 1. Get course detail
  const { data: detail } = useQuery({
    queryKey: ['course', courseSlug],
    queryFn: () => courseApi.getBySlug(courseSlug!),
    enabled: !!courseSlug,
  });

  // 2. Get learn content by ID
  const {
    data: learn,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['learn', detail?.id],
    queryFn: () => learningApi.getLearnContent(detail!.id),
    enabled: !!detail?.id,
  });

  // 3. Redirect to suggested lesson
  useEffect(() => {
    if (learn && !lessonId && learn.progress.suggestedLessonId) {
      navigate(`/learn/${courseSlug}/${learn.progress.suggestedLessonId}`, {
        replace: true,
      });
    }
  }, [learn, lessonId, courseSlug, navigate]);

  // 4. Flatten lessons
  const allLessons = useMemo(() => {
    if (!learn) return [];
    return learn.modules.flatMap((m) => m.lessons);
  }, [learn]);

  const currentLesson = useMemo(() => {
    if (!lessonId) return null;
    return allLessons.find((l) => l.id === lessonId) ?? null;
  }, [allLessons, lessonId]);

  const currentIndex = currentLesson
    ? allLessons.findIndex((l) => l.id === currentLesson.id)
    : -1;
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex >= 0 && currentIndex < allLessons.length - 1
      ? allLessons[currentIndex + 1]
      : null;

  // 5. Reset timer when lesson changes
  useEffect(() => {
    setSecondsOnPage(0);
    markingRef.current = false;
  }, [lessonId]);

  // 6. Tick timer once per second
  useEffect(() => {
    if (!currentLesson || currentLesson.isCompleted) return;
    const timer = window.setInterval(() => {
      setSecondsOnPage((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [currentLesson]);

  // 7. Auto-complete helper (shared by timer + video-ended)
  async function autoComplete() {
    if (!currentLesson || !learn) return;
    if (currentLesson.isCompleted) return;
    if (markingRef.current) return;
    markingRef.current = true;
    setError(null);
    try {
      await learningApi.markComplete(currentLesson.id);
      await queryClient.invalidateQueries({ queryKey: ['learn', learn.course.id] });
      await queryClient.invalidateQueries({ queryKey: ['my-courses'] });
      await queryClient.invalidateQueries({ queryKey: ['course', courseSlug] });
    } catch (err) {
      markingRef.current = false;
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setError(err.response.data.error.message);
      } else {
        setError('Could not update progress. Please try again.');
      }
    }
  }

  // 8. Auto-complete on timer for TEXT, PDF, or YouTube (can't reliably fire onEnded)
  useEffect(() => {
    if (!currentLesson || currentLesson.isCompleted) return;
    const isYouTubeVideo =
      currentLesson.type === 'VIDEO' &&
      !!currentLesson.contentUrl &&
      !!getYouTubeId(currentLesson.contentUrl);

    if (currentLesson.type === 'TEXT' && secondsOnPage >= TEXT_MIN_SECONDS) {
      void autoComplete();
    } else if (currentLesson.type === 'PDF' && secondsOnPage >= PDF_MIN_SECONDS) {
      void autoComplete();
    } else if (isYouTubeVideo) {
      const threshold = (currentLesson.durationSeconds ?? YOUTUBE_DEFAULT_SECONDS) + 5;
      if (secondsOnPage >= threshold) {
        void autoComplete();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsOnPage, currentLesson]);

  // ---------- Loading / error states ----------

  if (isLoading || !detail) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="h-96 bg-gray-100 rounded-2xl animate-pulse" />
          <div className="lg:col-span-3 h-96 bg-gray-100 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (isError || !learn) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-8">
        <div className="text-center max-w-md">
          <h1 className="text-2xl font-bold text-gray-900">Cannot load course</h1>
          <p className="mt-2 text-sm text-gray-600">
            You may not be enrolled in this course, or it may not exist.
          </p>
          <Link
            to="/courses"
            className="mt-6 inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            Back to catalog
          </Link>
        </div>
      </div>
    );
  }

  if (!currentLesson) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-8">
        <p className="text-sm text-gray-500">Opening course...</p>
      </div>
    );
  }

  // ---------- Quiz-aware state ----------

  const allLessonsDone =
    learn.progress.totalLessons > 0 &&
    learn.progress.completedLessons === learn.progress.totalLessons;
  const firstQuiz = learn.quizzes?.[0] ?? null;
  const courseTrulyComplete =
    learn.enrollment.status === 'COMPLETED' || !!learn.enrollment.certificateId;
  const activeQuiz = learn.quizzes?.find((q) => q.id === activeQuizId) ?? null;

  // ---------- Auto-complete helper text ----------
  const isYouTubeVideo =
    currentLesson.type === 'VIDEO' &&
    !!currentLesson.contentUrl &&
    !!getYouTubeId(currentLesson.contentUrl);

  let helperText: string | null = null;
  if (!currentLesson.isCompleted) {
    if (currentLesson.type === 'VIDEO' && !isYouTubeVideo) {
      helperText = 'This lesson will mark complete automatically when the video ends.';
    } else if (currentLesson.type === 'VIDEO' && isYouTubeVideo) {
      const threshold = (currentLesson.durationSeconds ?? YOUTUBE_DEFAULT_SECONDS) + 5;
      helperText = `Watch the video — it will complete automatically in ${Math.max(0, threshold - secondsOnPage)}s.`;
    } else if (currentLesson.type === 'TEXT') {
      const left = Math.max(0, TEXT_MIN_SECONDS - secondsOnPage);
      helperText = left > 0
        ? `Read the lesson — it will complete in ${left}s.`
        : 'Marking complete…';
    } else if (currentLesson.type === 'PDF') {
      const left = Math.max(0, PDF_MIN_SECONDS - secondsOnPage);
      helperText = left > 0
        ? `View the PDF — it will complete in ${left}s.`
        : 'Marking complete…';
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-3">
          <Link
            to={`/courses/${courseSlug}`}
            className="text-sm text-blue-600 hover:underline shrink-0"
          >
            ← Course
          </Link>
          <div className="flex-1 min-w-0">
            <h1 className="text-sm font-semibold text-gray-900 truncate">
              {learn.course.title}
            </h1>
            <p className="text-xs text-gray-500 truncate">
              {learn.course.instructor} · {learn.progress.completedLessons}/
              {learn.progress.totalLessons} complete
            </p>
          </div>
          <button
            onClick={() => setShowOutline((v) => !v)}
            className="lg:hidden rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
          >
            {showOutline ? 'Hide' : 'Outline'}
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <div
            className={`${showOutline ? 'block' : 'hidden'} lg:block lg:col-span-1 lg:sticky lg:top-20 lg:self-start`}
          >
            <LearningSidebar
              courseSlug={courseSlug!}
              modules={learn.modules}
              progress={learn.progress}
            />
          </div>

          {/* Main content */}
          <div className="lg:col-span-3">
            <div className="mb-4">
              <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                <span>{currentLesson.type}</span>
                {currentLesson.isCompleted && (
                  <span className="inline-block rounded-full bg-green-100 px-2 py-0.5 font-medium text-green-700">
                    ✓ Completed
                  </span>
                )}
              </div>
              <h2 className="text-xl font-bold text-gray-900">
                {currentLesson.title}
              </h2>
            </div>

            <LessonContent
              lesson={currentLesson}
              onVideoEnded={() => {
                if (currentLesson.type === 'VIDEO' && !currentLesson.isCompleted) {
                  void autoComplete();
                }
              }}
            />

            {error && (
              <div className="mt-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* Auto-completion helper */}
            {helperText && (
              <div className="mt-4 rounded-lg bg-blue-50 border border-blue-200 px-4 py-3 text-sm text-blue-800">
                {helperText}
              </div>
            )}

            {/* ===== Quiz CTA (lessons complete, quiz not passed) ===== */}
            {!courseTrulyComplete && allLessonsDone && firstQuiz && (
              <div
                className={`mt-6 rounded-2xl p-5 ${
                  firstQuiz.canTake
                    ? 'border border-blue-200 bg-blue-50'
                    : 'border border-red-200 bg-red-50'
                }`}
              >
                {firstQuiz.canTake ? (
                  <div className="flex items-start gap-3">
                    <span className="text-2xl">📝</span>
                    <div className="flex-1">
                      <h3 className="text-base font-semibold text-blue-900">
                        Final step: pass the quiz
                      </h3>
                      <p className="mt-1 text-sm text-blue-800">
                        You&apos;ve completed all {learn.progress.totalLessons}{' '}
                        lessons. Pass{' '}
                        <strong>&ldquo;{firstQuiz.title}&rdquo;</strong> (
                        {firstQuiz.passingScore}%) to earn your certificate.
                      </p>
                      <p className="mt-1 text-xs text-blue-700">
                        {firstQuiz.attemptsUsed} of {firstQuiz.maxAttempts}{' '}
                        attempt{firstQuiz.maxAttempts !== 1 ? 's' : ''} used ·{' '}
                        {firstQuiz.questionCount} question
                        {firstQuiz.questionCount !== 1 ? 's' : ''}
                      </p>
                      <p className="mt-2 text-xs text-blue-700">
                        Correct answers are only revealed when you pass — study
                        the lessons carefully before submitting.
                      </p>
                      <button
                        onClick={() => setActiveQuizId(firstQuiz.id)}
                        className="mt-3 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700"
                      >
                        Take quiz
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">
                    <span className="text-2xl">⚠️</span>
                    <div className="flex-1">
                      <h3 className="text-base font-semibold text-red-900">
                        No attempts remaining
                      </h3>
                      <p className="mt-1 text-sm text-red-800">
                        You used all {firstQuiz.maxAttempts} attempt
                        {firstQuiz.maxAttempts !== 1 ? 's' : ''} on{' '}
                        <strong>&ldquo;{firstQuiz.title}&rdquo;</strong> without
                        passing. The certificate for this course cannot be
                        issued.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ===== Course complete + certificate ===== */}
            {courseTrulyComplete && (
              <div className="mt-6 rounded-2xl border border-green-200 bg-green-50 p-5">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">🎉</span>
                  <div className="flex-1">
                    <h3 className="text-base font-semibold text-green-900">
                      Course completed!
                    </h3>
                    <p className="mt-1 text-sm text-green-700">
                      You&apos;ve finished all {learn.progress.totalLessons}{' '}
                      lessons
                      {firstQuiz ? ' and passed the quiz' : ''} in this course.
                      {learn.enrollment.certificateNumber && (
                        <>
                          {' '}
                          Your certificate{' '}
                          <strong>{learn.enrollment.certificateNumber}</strong>{' '}
                          has been issued.
                        </>
                      )}
                    </p>
                    {learn.enrollment.certificateId && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Link
                          to={`/certificates/${learn.enrollment.certificateId}`}
                          className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
                        >
                          View certificate
                        </Link>
                        {learn.enrollment.certificateNumber && (
                          <Link
                            to={`/verify-certificate/${learn.enrollment.certificateNumber}`}
                            className="rounded-lg border border-green-300 px-4 py-2 text-sm font-medium text-green-800 hover:bg-green-100"
                          >
                            Public verify page
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Navigation */}
            <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex gap-2">
                {prevLesson && (
                  <Link
                    to={`/learn/${courseSlug}/${prevLesson.id}`}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                  >
                    ← Previous
                  </Link>
                )}
              </div>

              <div className="flex gap-2">
                {nextLesson && (
                  <Link
                    to={`/learn/${courseSlug}/${nextLesson.id}`}
                    className="rounded-lg bg-green-600 px-5 py-2 text-sm font-medium text-white hover:bg-green-700"
                  >
                    Next lesson →
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quiz modal */}
      {activeQuiz && (
        <QuizPlayer
          quiz={activeQuiz}
          courseId={learn.course.id}
          onClose={() => setActiveQuizId(null)}
        />
      )}
    </div>
  );
}