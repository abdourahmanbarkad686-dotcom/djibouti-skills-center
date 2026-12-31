import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { quizApi } from '../../../services/apiClient';
import type {
  ApiError,
  CourseQuizStatus,
  StudentQuizTake,
  QuizAttemptResult,
  QuizAnswerInput,
} from '../../../types';

interface QuizPlayerProps {
  quiz: CourseQuizStatus;
  courseId: string;
  onClose: () => void;
}

type Phase = 'loading' | 'intro' | 'taking' | 'submitting' | 'result' | 'error';

function extractError(err: unknown): string {
  if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
    return err.response.data.error.message;
  }
  if (err instanceof Error) return err.message;
  return 'Something went wrong. Please try again.';
}

export function QuizPlayer({ quiz, courseId, onClose }: QuizPlayerProps) {
  const queryClient = useQueryClient();
  const [phase, setPhase] = useState<Phase>('loading');
  const [quizDetail, setQuizDetail] = useState<StudentQuizTake | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [result, setResult] = useState<QuizAttemptResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Fetch quiz questions on mount
  useEffect(() => {
    let cancelled = false;
    quizApi
      .getForStudent(quiz.id)
      .then((data) => {
        if (cancelled) return;
        setQuizDetail(data);
        setPhase('intro');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(extractError(err));
        setPhase('error');
      });
    return () => {
      cancelled = true;
    };
  }, [quiz.id]);

  // Escape key closes modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  function handleStart() {
    setAnswers({});
    setCurrentIdx(0);
    setPhase('taking');
  }

  function handleSelectOption(qId: string, optId: string) {
    setAnswers((prev) => ({ ...prev, [qId]: optId }));
  }

  async function handleSubmit() {
    if (!quizDetail) return;
    if (!quizDetail.quiz.questions.every((q) => answers[q.id])) {
      setError('Please answer all questions before submitting.');
      return;
    }

    const arr: QuizAnswerInput[] = quizDetail.quiz.questions.map((q) => ({
      questionId: q.id,
      optionId: answers[q.id],
    }));

    setPhase('submitting');
    setError(null);
    try {
      const res = await quizApi.submitAttempt(quiz.id, arr);
      setResult(res);
      setPhase('result');
      await queryClient.invalidateQueries({ queryKey: ['learn', courseId] });
      await queryClient.invalidateQueries({ queryKey: ['quiz-take', quiz.id] });
    } catch (err) {
      setError(extractError(err));
      setPhase('taking');
    }
  }

  async function handleRetake() {
    setPhase('loading');
    setResult(null);
    setError(null);
    try {
      const data = await quizApi.getForStudent(quiz.id);
      setQuizDetail(data);
      setAnswers({});
      setCurrentIdx(0);
      setPhase('intro');
    } catch (err) {
      setError(extractError(err));
      setPhase('error');
    }
  }

  // ---------- Phase renderers ----------

  const content = (() => {
    if (phase === 'loading') {
      return (
        <div className="p-12 text-center">
          <p className="text-sm text-gray-500">Loading quiz…</p>
        </div>
      );
    }

    if (phase === 'error' || !quizDetail) {
      return (
        <div className="p-8">
          <h2 className="text-lg font-semibold text-red-700">Cannot load quiz</h2>
          <p className="mt-2 text-sm text-gray-600">{error ?? 'Please try again.'}</p>
          <button
            onClick={onClose}
            className="mt-4 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            Close
          </button>
        </div>
      );
    }

    if (phase === 'intro') {
      return (
        <div className="p-8">
          <div className="mb-4">
            <span className="inline-block rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
              Quiz
            </span>
          </div>
          <h2 className="text-xl font-bold text-gray-900">{quizDetail.quiz.title}</h2>
          <p className="mt-2 text-sm text-gray-600">
            {quizDetail.quiz.questions.length} question
            {quizDetail.quiz.questions.length !== 1 ? 's' : ''} ·{' '}
            {quizDetail.quiz.passingScore}% to pass · {quizDetail.remainingAttempts}{' '}
            attempt
            {quizDetail.remainingAttempts !== 1 ? 's' : ''} remaining
          </p>
          <p className="mt-4 text-sm text-gray-600">
            Answer all questions, then submit. You&apos;ll see your score right
            away and your certificate will be issued as soon as you pass.
          </p>
          <div className="mt-6 flex gap-2">
            <button
              onClick={handleStart}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              Start quiz
            </button>
            <button
              onClick={onClose}
              className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              Cancel
            </button>
          </div>
        </div>
      );
    }

    if (phase === 'taking' || phase === 'submitting') {
      const q = quizDetail.quiz.questions[currentIdx];
      const total = quizDetail.quiz.questions.length;
      const selected = answers[q.id];
      const isLast = currentIdx === total - 1;
      const allAnswered = quizDetail.quiz.questions.every((qq) => answers[qq.id]);
      const isSubmitting = phase === 'submitting';

      return (
        <div className="p-8">
          <div className="mb-2 flex items-center justify-between text-xs text-gray-500">
            <span>
              Question {currentIdx + 1} of {total}
            </span>
            <button
              onClick={onClose}
              className="text-lg text-gray-400 hover:text-gray-600 leading-none"
              aria-label="Close"
            >
              ×
            </button>
          </div>
          <div className="h-1 w-full rounded-full bg-gray-100 overflow-hidden mb-6">
            <div
              className="h-full bg-blue-600 transition-all"
              style={{ width: `${((currentIdx + 1) / total) * 100}%` }}
            />
          </div>

          <h3 className="text-lg font-semibold text-gray-900">{q.text}</h3>

          <div className="mt-4 space-y-2">
            {q.options.map((opt) => (
              <label
                key={opt.id}
                className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                  selected === opt.id
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:bg-gray-50'
                }`}
              >
                <input
                  type="radio"
                  name={q.id}
                  value={opt.id}
                  checked={selected === opt.id}
                  onChange={() => handleSelectOption(q.id, opt.id)}
                  disabled={isSubmitting}
                  className="mt-1"
                />
                <span className="text-sm text-gray-800">{opt.text}</span>
              </label>
            ))}
          </div>

          {error && (
            <div className="mt-4 rounded-lg bg-red-50 border border-red-200 px-4 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="mt-6 flex items-center justify-between">
            <button
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              disabled={currentIdx === 0 || isSubmitting}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-40"
            >
              ← Previous
            </button>

            {isLast ? (
              <button
                onClick={handleSubmit}
                disabled={!allAnswered || isSubmitting}
                className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {isSubmitting ? 'Submitting…' : 'Submit quiz'}
              </button>
            ) : (
              <button
                onClick={() => setCurrentIdx((i) => Math.min(total - 1, i + 1))}
                disabled={!selected || isSubmitting}
                className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                Next →
              </button>
            )}
          </div>

          {isLast && !allAnswered && (
            <p className="mt-3 text-xs text-gray-500 text-right">
              Answer all questions to submit.
            </p>
          )}
        </div>
      );
    }

    if (phase === 'result' && result) {
      const passed = result.attempt.passed;
      const remainingAfter = quizDetail.remainingAttempts - 1;
      const canRetake = !passed && remainingAfter > 0;

      return (
        <div className="p-8">
          <div
            className={`rounded-2xl p-5 ${
              passed
                ? 'bg-green-50 border border-green-200'
                : 'bg-red-50 border border-red-200'
            }`}
          >
            <div className="flex items-start gap-3">
              <span className="text-3xl">{passed ? '🎉' : '😕'}</span>
              <div className="flex-1">
                <h2
                  className={`text-xl font-bold ${
                    passed ? 'text-green-900' : 'text-red-900'
                  }`}
                >
                  {passed ? 'You passed!' : 'Not quite'}
                </h2>
                <p
                  className={`mt-1 text-sm ${
                    passed ? 'text-green-700' : 'text-red-700'
                  }`}
                >
                  Your score: <strong>{result.attempt.score}%</strong> (needed{' '}
                  {quizDetail.quiz.passingScore}% to pass)
                </p>
              </div>
            </div>

            {passed && result.certificate && (
              <div className="mt-4 pt-4 border-t border-green-200">
                <p className="text-sm text-green-900 font-medium">
                  Certificate {result.certificate.number} has been issued!
                </p>
                <Link
                  to={`/certificates/${result.certificate.id}`}
                  className="mt-3 inline-block rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
                >
                  View certificate
                </Link>
              </div>
            )}

            {passed && !result.certificate && (
              <p className="mt-3 text-sm text-green-700">
                Certificate is being prepared. Check your Certificates page in a
                moment.
              </p>
            )}

            {!passed && canRetake && (
              <p className="mt-3 text-sm text-red-700">
                You have {remainingAfter} attempt
                {remainingAfter !== 1 ? 's' : ''} remaining. Review the correct
                answers below, then try again.
              </p>
            )}

            {!passed && !canRetake && (
              <p className="mt-3 text-sm text-red-700">
                You&apos;ve used all {quizDetail.quiz.maxAttempts} attempts. The
                certificate for this course cannot be issued.
              </p>
            )}
          </div>

                   {/* Review — ONLY on pass. On fail, student must re-learn. */}
          {passed && result.correctAnswers ? (
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">
                Review your answers
              </h3>
              <div className="space-y-3">
                {quizDetail.quiz.questions.map((q, i) => {
                  const correctOptId = result.correctAnswers![q.id];
                  const studentOptId = answers[q.id];
                  const isCorrect = correctOptId === studentOptId;
                  return (
                    <div
                      key={q.id}
                      className="rounded-lg border border-gray-200 p-3"
                    >
                      <div className="flex items-start gap-2">
                        <span
                          className={`text-sm font-bold ${
                            isCorrect ? 'text-green-600' : 'text-red-600'
                          }`}
                        >
                          {isCorrect ? '✓' : '✗'}
                        </span>
                        <p className="text-sm font-medium text-gray-900">
                          Q{i + 1}. {q.text}
                        </p>
                      </div>
                      <div className="mt-2 ml-6 space-y-1">
                        {q.options.map((opt) => {
                          const isCorrectOpt = opt.id === correctOptId;
                          const isStudentOpt = opt.id === studentOptId;
                          return (
                            <div
                              key={opt.id}
                              className={`rounded px-2 py-1 text-xs ${
                                isCorrectOpt
                                  ? 'bg-green-100 text-green-900 font-medium'
                                  : isStudentOpt && !isCorrect
                                    ? 'bg-red-100 text-red-900'
                                    : 'text-gray-600'
                              }`}
                            >
                              {opt.text}
                              {isCorrectOpt && ' — correct'}
                              {isStudentOpt && !isCorrect && ' — your answer'}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : !passed ? (
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <div className="flex items-start gap-3">
                <span className="text-2xl">📚</span>
                <div className="flex-1">
                  <h3 className="text-base font-semibold text-amber-900">
                    Review the lessons before trying again
                  </h3>
                  <p className="mt-1 text-sm text-amber-800">
                    Correct answers are <strong>not revealed</strong> after a
                    failed attempt. The answers are in the course material —
                    go back to the lessons, study them carefully, then retake
                    the quiz.
                  </p>
                  {canRetake && (
                    <p className="mt-2 text-xs text-amber-700">
                      You have {remainingAfter} attempt
                      {remainingAfter !== 1 ? 's' : ''} remaining.
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : null}

          <div className="mt-6 flex gap-2 justify-end">
            {canRetake && (
              <button
                onClick={handleRetake}
                className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Try again
              </button>
            )}
            <button
              onClick={onClose}
              className="rounded-lg border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              {passed ? 'Done' : 'Close'}
            </button>
          </div>
        </div>
      );
    }

    return null;
  })();

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {content}
      </div>
    </div>
  );
}