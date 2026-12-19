import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { teacherApi } from '../../../services/apiClient';
import { CourseStatusBadge } from '../components/CourseStatusBadge';
import { ModuleCard } from '../components/ModuleCard';
import { QuizBuilder } from '../components/QuizBuilder';
import type { LessonFormValues } from '../components/LessonForm';
import type { ApiError } from '../../../types';
import axios from 'axios';

export function CourseBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [addingModule, setAddingModule] = useState(false);
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: course, isLoading, isError } = useQuery({
    queryKey: ['teacher-course', id],
    queryFn: () => teacherApi.getCourse(id!),
    enabled: !!id,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['teacher-course', id] });

  function handleError(err: unknown) {
    if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
      setError(err.response.data.error.message);
    } else {
      setError('Something went wrong. Please try again.');
    }
  }

  if (isLoading) {
    return <div className="h-96 bg-gray-100 rounded-2xl animate-pulse" />;
  }

  if (isError || !course) {
    return (
      <div className="text-center py-16">
        <h1 className="text-2xl font-bold text-gray-900">Course not found</h1>
        <Link to="/teacher" className="mt-4 inline-block text-blue-600 hover:underline">
          Back to My Courses
        </Link>
      </div>
    );
  }

  const editable = course.status === 'DRAFT' || course.status === 'REJECTED';
  const totalLessons = course.modules.reduce((s, m) => s + m.lessons.length, 0);
  const canSubmit = editable && totalLessons > 0;

  // ---------- Module handlers ----------
  async function handleAddModule() {
    if (newModuleTitle.trim().length < 3) {
      setError('Module title must be at least 3 characters');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await teacherApi.createModule(course!.id, newModuleTitle.trim());
      await invalidate();
      setNewModuleTitle('');
      setAddingModule(false);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleRenameModule(moduleId: string, title: string) {
    setError(null);
    try {
      await teacherApi.updateModule(moduleId, title);
      await invalidate();
    } catch (err) {
      handleError(err);
      throw err;
    }
  }

  async function handleDeleteModule(moduleId: string) {
    setError(null);
    try {
      await teacherApi.deleteModule(moduleId);
      await invalidate();
    } catch (err) {
      handleError(err);
    }
  }

  async function handleMoveModule(moduleId: string, direction: 'up' | 'down') {
    if (!course) return;
    const ids = course.modules
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((m) => m.id);
    const idx = ids.indexOf(moduleId);
    const target = direction === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= ids.length) return;
    [ids[idx], ids[target]] = [ids[target], ids[idx]];

    setError(null);
    try {
      await teacherApi.reorderModules(course.id, ids);
      await invalidate();
    } catch (err) {
      handleError(err);
    }
  }

  // ---------- Lesson handlers ----------
  async function handleCreateLesson(moduleId: string, values: LessonFormValues) {
    setError(null);
    try {
      await teacherApi.createLesson(moduleId, {
        type: values.type,
        title: values.title,
        contentUrl: values.contentUrl || undefined,
        contentText: values.contentText || undefined,
        durationSeconds:
          typeof values.durationSeconds === 'number' ? values.durationSeconds : undefined,
        isPreview: values.isPreview,
      });
      await invalidate();
    } catch (err) {
      handleError(err);
      throw err;
    }
  }

  async function handleUpdateLesson(lessonId: string, values: LessonFormValues) {
    setError(null);
    try {
      await teacherApi.updateLesson(lessonId, {
        title: values.title,
        contentUrl: values.contentUrl || undefined,
        contentText: values.contentText || undefined,
        durationSeconds:
          typeof values.durationSeconds === 'number' ? values.durationSeconds : undefined,
        isPreview: values.isPreview,
      });
      await invalidate();
    } catch (err) {
      handleError(err);
      throw err;
    }
  }

  async function handleDeleteLesson(lessonId: string) {
    setError(null);
    try {
      await teacherApi.deleteLesson(lessonId);
      await invalidate();
    } catch (err) {
      handleError(err);
    }
  }

  async function handleMoveLesson(moduleId: string, lessonId: string, direction: 'up' | 'down') {
    if (!course) return;
    const mod = course.modules.find((m) => m.id === moduleId);
    if (!mod) return;
    const ids = mod.lessons
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((l) => l.id);
    const idx = ids.indexOf(lessonId);
    const target = direction === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= ids.length) return;
    [ids[idx], ids[target]] = [ids[target], ids[idx]];

    setError(null);
    try {
      await teacherApi.reorderLessons(moduleId, ids);
      await invalidate();
    } catch (err) {
      handleError(err);
    }
  }

  // ---------- Submit ----------
  async function handleSubmit() {
    if (!course) return;
    if (!confirm(`Submit "${course.title}" for review? You won't be able to edit until an admin approves or rejects it.`)) {
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await teacherApi.submitCourse(course.id);
      await queryClient.invalidateQueries({ queryKey: ['teacher-courses'] });
      await invalidate();
      navigate('/teacher');
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-4xl">
      <Link to="/teacher" className="text-sm text-blue-600 hover:underline">
        ← Back to My Courses
      </Link>

      <div className="mt-4 mb-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <CourseStatusBadge status={course.status} />
            <span className="text-xs text-gray-500">{course.category.name}</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{course.title}</h1>
          <p className="mt-1 text-sm text-gray-600">
            {course.modules.length} modules • {totalLessons} lessons •{' '}
            {course.enrollmentCount} enrolled
          </p>
        </div>

        <div className="flex gap-2">
          {editable && (
            <Link
              to={`/teacher/courses/${course.id}/edit`}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
            >
              Edit details
            </Link>
          )}
          {editable && canSubmit && (
            <button
              onClick={handleSubmit}
              disabled={busy}
              className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
            >
              {busy ? 'Submitting...' : 'Submit for review'}
            </button>
          )}
                      <div className="mt-10">
        <QuizBuilder courseId={course.id} editable={true} />
      </div>
        </div>
      </div>

      {course.status === 'PENDING_REVIEW' && (
        <div className="mb-4 rounded-lg bg-yellow-50 border border-yellow-200 px-4 py-3 text-sm text-yellow-800">
          This course is awaiting admin review. You cannot edit it until it is approved or rejected.
        </div>
      )}

      {course.status === 'REJECTED' && course.rejectionReason && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          <strong>Rejected:</strong> {course.rejectionReason}
          <p className="mt-1 text-xs">You can edit the course and resubmit.</p>
        </div>
      )}

      {editable && !canSubmit && (
        <div className="mb-4 rounded-lg bg-blue-50 border border-blue-200 px-4 py-3 text-sm text-blue-800">
          Add at least one module with one lesson to submit for review.
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="space-y-4">
        {course.modules
          .slice()
          .sort((a, b) => a.position - b.position)
          .map((module, idx) => (
            <ModuleCard
              key={module.id}
              module={module}
              index={idx}
              totalModules={course.modules.length}
              editable={editable}
              onRename={handleRenameModule}
              onDelete={handleDeleteModule}
              onMoveUp={() => handleMoveModule(module.id, 'up')}
              onMoveDown={() => handleMoveModule(module.id, 'down')}
              onCreateLesson={handleCreateLesson}
              onUpdateLesson={handleUpdateLesson}
              onDeleteLesson={handleDeleteLesson}
              onMoveLessonUp={(_mid, lid) => handleMoveLesson(module.id, lid, 'up')}
              onMoveLessonDown={(_mid, lid) => handleMoveLesson(module.id, lid, 'down')}
            />
          ))}

        {editable && (
          addingModule ? (
            <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Module title
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newModuleTitle}
                  onChange={(e) => setNewModuleTitle(e.target.value)}
                  placeholder="e.g. Introduction to JavaScript"
                  autoFocus
                  className="flex-1 rounded border border-gray-300 px-3 py-2 text-sm"
                />
                <button
                  onClick={handleAddModule}
                  disabled={busy}
                  className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {busy ? 'Adding...' : 'Add'}
                </button>
                <button
                  onClick={() => {
                    setAddingModule(false);
                    setNewModuleTitle('');
                  }}
                  className="rounded border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setAddingModule(true)}
              className="w-full rounded-2xl border-2 border-dashed border-gray-300 px-4 py-4 text-sm font-medium text-gray-600 hover:bg-white hover:border-blue-400 hover:text-blue-600"
            >
              + Add module
            </button>
          )
        )}
      </div>
    </div>
  );
}