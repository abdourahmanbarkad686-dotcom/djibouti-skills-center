import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { quizApi } from '../../../services/apiClient';
import type {
  ApiError,
  TeacherQuizListItem,
  TeacherQuestion,
} from '../../../types';

// ============================================================================
// QuizBuilder — Teacher quiz CRUD UI
// ============================================================================

interface QuizBuilderProps {
  courseId: string;
  editable: boolean;
}

export function QuizBuilder({ courseId, editable }: QuizBuilderProps) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [addingQuiz, setAddingQuiz] = useState(false);
  const [newQuizTitle, setNewQuizTitle] = useState('');
  const [newQuizPassing, setNewQuizPassing] = useState(70);
  const [newQuizMaxAttempts, setNewQuizMaxAttempts] = useState(3);
  const [busy, setBusy] = useState(false);
  const [expandedQuizId, setExpandedQuizId] = useState<string | null>(null);

  const { data: quizzes = [], isLoading } = useQuery({
    queryKey: ['teacher-quizzes', courseId],
    queryFn: () => quizApi.listForCourse(courseId),
  });

  const invalidateList = () =>
    queryClient.invalidateQueries({ queryKey: ['teacher-quizzes', courseId] });

  function handleError(err: unknown) {
    if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
      setError(err.response.data.error.message);
    } else {
      setError('Something went wrong. Please try again.');
    }
  }

  async function handleAddQuiz() {
    if (newQuizTitle.trim().length < 3) {
      setError('Quiz title must be at least 3 characters');
      return;
    }
    if (newQuizPassing < 1 || newQuizPassing > 100) {
      setError('Passing score must be between 1 and 100');
      return;
    }
    if (newQuizMaxAttempts < 1 || newQuizMaxAttempts > 10) {
      setError('Max attempts must be between 1 and 10');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await quizApi.create(courseId, {
        title: newQuizTitle.trim(),
        passingScore: newQuizPassing,
        maxAttempts: newQuizMaxAttempts,
      });
      await invalidateList();
      setNewQuizTitle('');
      setNewQuizPassing(70);
      setNewQuizMaxAttempts(3);
      setAddingQuiz(false);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteQuiz(quizId: string, title: string) {
    if (
      !confirm(
        `Delete quiz "${title}"? This will remove all questions, options, and student attempts.`,
      )
    ) {
      return;
    }
    setError(null);
    try {
      await quizApi.remove(quizId);
      if (expandedQuizId === quizId) setExpandedQuizId(null);
      await invalidateList();
    } catch (err) {
      handleError(err);
    }
  }

  if (isLoading) {
    return <div className="h-32 bg-gray-100 rounded-2xl animate-pulse" />;
  }

  return (
    <div>
      <div className="mb-4">
        <h2 className="text-lg font-bold text-gray-900">
          Quizzes
          {quizzes.length > 0 && (
            <span className="ml-2 text-sm font-normal text-gray-500">
              ({quizzes.length})
            </span>
          )}
        </h2>
        <p className="mt-1 text-xs text-gray-500">
          Optional. If you add quizzes, students must pass them (after
          completing all lessons) to earn a certificate.
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="space-y-4">
        {quizzes.length === 0 && !addingQuiz && (
          <div className="rounded-2xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500">
            No quizzes yet.
            {editable && ' Add one to start assessing your students.'}
          </div>
        )}

        {quizzes.map((quiz) => (
          <QuizCard
            key={quiz.id}
            quiz={quiz}
            editable={editable}
            expanded={expandedQuizId === quiz.id}
            onToggle={() =>
              setExpandedQuizId(expandedQuizId === quiz.id ? null : quiz.id)
            }
            onDelete={() => handleDeleteQuiz(quiz.id, quiz.title)}
            onListChange={invalidateList}
            onError={handleError}
          />
        ))}

        {editable &&
          (addingQuiz ? (
            <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Quiz title
                </label>
                <input
                  type="text"
                  value={newQuizTitle}
                  onChange={(e) => setNewQuizTitle(e.target.value)}
                  placeholder="e.g. Final Assessment"
                  autoFocus
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Passing score (%)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={newQuizPassing}
                    onChange={(e) =>
                      setNewQuizPassing(Number(e.target.value))
                    }
                    className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Max attempts
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={newQuizMaxAttempts}
                    onChange={(e) =>
                      setNewQuizMaxAttempts(Number(e.target.value))
                    }
                    className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleAddQuiz}
                  disabled={busy}
                  className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {busy ? 'Creating...' : 'Create quiz'}
                </button>
                <button
                  onClick={() => {
                    setAddingQuiz(false);
                    setNewQuizTitle('');
                    setNewQuizPassing(70);
                    setNewQuizMaxAttempts(3);
                  }}
                  className="rounded border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-white"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setAddingQuiz(true)}
              className="w-full rounded-2xl border-2 border-dashed border-gray-300 px-4 py-4 text-sm font-medium text-gray-600 hover:bg-white hover:border-blue-400 hover:text-blue-600"
            >
              + Add quiz
            </button>
          ))}
      </div>
    </div>
  );
}

// ============================================================================
// QuizCard — one quiz, expandable to show questions
// ============================================================================

function QuizCard({
  quiz,
  editable,
  expanded,
  onToggle,
  onDelete,
  onListChange,
  onError,
}: {
  quiz: TeacherQuizListItem;
  editable: boolean;
  expanded: boolean;
  onToggle: () => void;
  onDelete: () => void;
  onListChange: () => Promise<void> | void;
  onError: (err: unknown) => void;
}) {
  const questionCount = quiz._count?.questions ?? 0;
  const attemptCount = quiz._count?.attempts ?? 0;

  return (
    <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-semibold text-gray-900 truncate">
              {quiz.title}
            </h3>
            <p className="mt-1 text-xs text-gray-500">
              {questionCount} question{questionCount !== 1 ? 's' : ''} •{' '}
              {quiz.passingScore}% to pass • {quiz.maxAttempts} attempt
              {quiz.maxAttempts !== 1 ? 's' : ''} allowed • {attemptCount}{' '}
              attempt{attemptCount !== 1 ? 's' : ''} taken
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={onToggle}
              className="rounded border border-gray-300 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100"
            >
              {expanded ? 'Hide questions' : 'Show questions'}
            </button>
            {editable && (
              <button
                onClick={onDelete}
                className="rounded border border-red-300 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
              >
                Delete
              </button>
            )}
          </div>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-gray-100 p-4 bg-gray-50/50">
          <QuestionList
            quizId={quiz.id}
            editable={editable}
            onListChange={onListChange}
            onError={onError}
          />
        </div>
      )}
    </div>
  );
}

// ============================================================================
// QuestionList — fetches quiz detail, renders questions + add form
// ============================================================================

function QuestionList({
  quizId,
  editable,
  onListChange,
  onError,
}: {
  quizId: string;
  editable: boolean;
  onListChange: () => Promise<void> | void;
  onError: (err: unknown) => void;
}) {
  const queryClient = useQueryClient();
  const [addingQuestion, setAddingQuestion] = useState(false);
  const [newQuestionText, setNewQuestionText] = useState('');
  const [busy, setBusy] = useState(false);

  const { data: quiz, isLoading } = useQuery({
    queryKey: ['teacher-quiz', quizId],
    queryFn: () => quizApi.getForTeacher(quizId),
  });

  const invalidateAll = async () => {
    await queryClient.invalidateQueries({ queryKey: ['teacher-quiz', quizId] });
    await onListChange();
  };

  async function handleAddQuestion() {
    if (newQuestionText.trim().length < 3) {
      onError(new Error('Question text must be at least 3 characters'));
      return;
    }
    setBusy(true);
    try {
      await quizApi.addQuestion(quizId, newQuestionText.trim());
      await invalidateAll();
      setNewQuestionText('');
      setAddingQuestion(false);
    } catch (err) {
      onError(err);
    } finally {
      setBusy(false);
    }
  }

  if (isLoading) {
    return <div className="h-24 bg-gray-100 rounded animate-pulse" />;
  }

  if (!quiz) return null;

  const incomplete = quiz.questions.filter(
    (q) => q.options.length < 2 || !q.options.some((o) => o.isCorrect),
  );

  return (
    <div className="space-y-3">
      {incomplete.length > 0 && editable && (
        <div className="rounded-lg bg-yellow-50 border border-yellow-200 px-3 py-2 text-xs text-yellow-800">
          ⚠ {incomplete.length} question{incomplete.length !== 1 ? 's' : ''} need
          {incomplete.length === 1 ? 's' : ''} attention — each needs at least
          2 options and 1 correct answer.
        </div>
      )}

      {quiz.questions.length === 0 && !addingQuestion && (
        <div className="text-center text-sm text-gray-500 py-4">
          No questions yet.{editable && ' Add one below.'}
        </div>
      )}

      {quiz.questions.map((q, idx) => (
        <QuestionCard
          key={q.id}
          question={q}
          index={idx}
          editable={editable}
          onInvalidate={invalidateAll}
          onError={onError}
        />
      ))}

      {editable &&
        (addingQuestion ? (
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Question text
            </label>
            <textarea
              value={newQuestionText}
              onChange={(e) => setNewQuestionText(e.target.value)}
              placeholder="e.g. What does JSX stand for?"
              autoFocus
              rows={2}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
            />
            <div className="mt-2 flex gap-2">
              <button
                onClick={handleAddQuestion}
                disabled={busy}
                className="rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {busy ? 'Adding...' : 'Add question'}
              </button>
              <button
                onClick={() => {
                  setAddingQuestion(false);
                  setNewQuestionText('');
                }}
                className="rounded border border-gray-300 px-3 py-1.5 text-xs text-gray-700 hover:bg-white"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setAddingQuestion(true)}
            className="w-full rounded-lg border border-dashed border-gray-300 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-white hover:border-blue-400 hover:text-blue-600"
          >
            + Add question
          </button>
        ))}
    </div>
  );
}

// ============================================================================
// QuestionCard — one question with options
// ============================================================================

function QuestionCard({
  question,
  index,
  editable,
  onInvalidate,
  onError,
}: {
  question: TeacherQuestion;
  index: number;
  editable: boolean;
  onInvalidate: () => Promise<void> | void;
  onError: (err: unknown) => void;
}) {
  const [addingOption, setAddingOption] = useState(false);
  const [newOptionText, setNewOptionText] = useState('');
  const [newOptionCorrect, setNewOptionCorrect] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleAddOption() {
    if (newOptionText.trim().length < 1) {
      onError(new Error('Option text is required'));
      return;
    }
    setBusy(true);
    try {
      await quizApi.addOption(question.id, {
        text: newOptionText.trim(),
        isCorrect: newOptionCorrect,
      });
      await onInvalidate();
      setNewOptionText('');
      setNewOptionCorrect(false);
      setAddingOption(false);
    } catch (err) {
      onError(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleSetCorrect(optionId: string) {
    const alreadyCorrect = question.options.find(
      (o) => o.id === optionId && o.isCorrect,
    );
    if (alreadyCorrect) return;

    setBusy(true);
    try {
      const prevCorrect = question.options.find((o) => o.isCorrect);
      if (prevCorrect && prevCorrect.id !== optionId) {
        await quizApi.updateOption(prevCorrect.id, { isCorrect: false });
      }
      await quizApi.updateOption(optionId, { isCorrect: true });
      await onInvalidate();
    } catch (err) {
      onError(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteQuestion() {
    if (
      !confirm(
        `Delete this question? "${question.text.slice(0, 60)}${
          question.text.length > 60 ? '…' : ''
        }"`,
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      await quizApi.removeQuestion(question.id);
      await onInvalidate();
    } catch (err) {
      onError(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteOption(optionId: string) {
    setBusy(true);
    try {
      await quizApi.removeOption(optionId);
      await onInvalidate();
    } catch (err) {
      onError(err);
    } finally {
      setBusy(false);
    }
  }

  const hasCorrect = question.options.some((o) => o.isCorrect);

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3">
      <div className="flex items-start gap-2">
        <span className="text-xs font-bold text-gray-400 mt-0.5 flex-shrink-0">
          Q{index + 1}
        </span>
        <p className="flex-1 text-sm font-medium text-gray-900">{question.text}</p>
        {editable && (
          <button
            onClick={handleDeleteQuestion}
            disabled={busy}
            className="text-xs text-red-600 hover:underline disabled:opacity-50 flex-shrink-0"
          >
            Delete
          </button>
        )}
      </div>

      <div className="mt-2 ml-6 space-y-1">
        {question.options.map((opt) => (
          <div
            key={opt.id}
            className={`flex items-center gap-2 rounded px-2 py-1.5 text-sm ${
              opt.isCorrect ? 'bg-green-50' : 'bg-gray-50'
            }`}
          >
            <button
              onClick={() => editable && handleSetCorrect(opt.id)}
              disabled={!editable || busy}
              className={`h-4 w-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                opt.isCorrect ? 'border-green-600 bg-green-600' : 'border-gray-300'
              } ${editable ? 'cursor-pointer' : 'cursor-default'}`}
              title={
                opt.isCorrect
                  ? 'Correct answer'
                  : editable
                    ? 'Click to mark as correct'
                    : ''
              }
            >
              {opt.isCorrect && (
                <span className="text-white text-[10px] leading-none">✓</span>
              )}
            </button>
            <span className="flex-1 text-gray-800 break-words">{opt.text}</span>
            {editable && (
              <button
                onClick={() => handleDeleteOption(opt.id)}
                disabled={busy}
                className="text-xs text-red-600 hover:underline disabled:opacity-50 flex-shrink-0"
                title="Delete option"
              >
                ×
              </button>
            )}
          </div>
        ))}

        {!hasCorrect && question.options.length > 0 && editable && (
          <p className="text-xs text-yellow-700 pl-1">
            No correct answer set yet — click the circle next to the right
            option.
          </p>
        )}

        {editable &&
          question.options.length < 6 &&
          (addingOption ? (
            <div className="mt-2 rounded border border-blue-200 bg-blue-50 p-2 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newOptionText}
                  onChange={(e) => setNewOptionText(e.target.value)}
                  placeholder="Option text"
                  autoFocus
                  className="flex-1 rounded border border-gray-300 px-2 py-1 text-sm"
                />
                <label className="flex items-center gap-1 text-xs text-gray-700 flex-shrink-0">
                  <input
                    type="checkbox"
                    checked={newOptionCorrect}
                    onChange={(e) => setNewOptionCorrect(e.target.checked)}
                  />
                  Correct
                </label>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleAddOption}
                  disabled={busy}
                  className="rounded bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {busy ? 'Adding...' : 'Add option'}
                </button>
                <button
                  onClick={() => {
                    setAddingOption(false);
                    setNewOptionText('');
                    setNewOptionCorrect(false);
                  }}
                  className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-white"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setAddingOption(true)}
              className="mt-1 text-xs text-blue-600 hover:underline"
            >
              + Add option
            </button>
          ))}
      </div>
    </div>
  );
}