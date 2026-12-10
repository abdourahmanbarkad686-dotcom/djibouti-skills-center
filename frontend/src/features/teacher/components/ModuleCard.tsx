import { useState } from 'react';
import type { TeacherModule, TeacherLesson } from '../../../types';
import { LessonForm, type LessonFormValues } from './LessonForm';

const LESSON_ICON: Record<string, string> = {
  VIDEO: '▶',
  TEXT: '📄',
  PDF: '📕',
};

const LESSON_TYPE_LABEL: Record<string, string> = {
  VIDEO: 'Video',
  TEXT: 'Text',
  PDF: 'PDF',
};

interface ModuleCardProps {
  module: TeacherModule;
  index: number;
  totalModules: number;
  editable: boolean;
  onRename: (moduleId: string, title: string) => Promise<void>;
  onDelete: (moduleId: string) => Promise<void>;
  onMoveUp: (moduleId: string) => Promise<void>;
  onMoveDown: (moduleId: string) => Promise<void>;
  onCreateLesson: (moduleId: string, values: LessonFormValues) => Promise<void>;
  onUpdateLesson: (
    lessonId: string,
    values: LessonFormValues,
  ) => Promise<void>;
  onDeleteLesson: (lessonId: string) => Promise<void>;
  onMoveLessonUp: (moduleId: string, lessonId: string) => Promise<void>;
  onMoveLessonDown: (moduleId: string, lessonId: string) => Promise<void>;
}

export function ModuleCard({
  module,
  index,
  totalModules,
  editable,
  onRename,
  onDelete,
  onMoveUp,
  onMoveDown,
  onCreateLesson,
  onUpdateLesson,
  onDeleteLesson,
  onMoveLessonUp,
  onMoveLessonDown,
}: ModuleCardProps) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(module.title);
  const [addingLesson, setAddingLesson] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSaveTitle() {
    if (titleDraft.trim().length < 3) return;
    setBusy(true);
    try {
      await onRename(module.id, titleDraft.trim());
      setEditingTitle(false);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!confirm(`Delete "${module.title}" and all its lessons?`)) return;
    setBusy(true);
    try {
      await onDelete(module.id);
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateLesson(values: LessonFormValues) {
    await onCreateLesson(module.id, values);
    setAddingLesson(false);
  }

  return (
    <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-gray-100 bg-gray-50 px-4 py-3">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-gray-500">Module {index + 1}</p>
          {editingTitle ? (
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                className="flex-1 rounded border border-gray-300 px-2 py-1 text-sm"
                autoFocus
              />
              <button
                onClick={handleSaveTitle}
                disabled={busy}
                className="rounded bg-blue-600 px-2 py-1 text-xs font-medium text-white hover:bg-blue-700"
              >
                Save
              </button>
              <button
                onClick={() => {
                  setEditingTitle(false);
                  setTitleDraft(module.title);
                }}
                className="rounded border border-gray-300 px-2 py-1 text-xs font-medium text-gray-700"
              >
                Cancel
              </button>
            </div>
          ) : (
            <h3 className="mt-0.5 text-sm font-semibold text-gray-900 truncate">
              {module.title}
            </h3>
          )}
        </div>

        {editable && !editingTitle && (
          <div className="flex gap-1">
            <button
              onClick={() => onMoveUp(module.id)}
              disabled={busy || index === 0}
              className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 disabled:opacity-30"
              title="Move up"
            >
              ↑
            </button>
            <button
              onClick={() => onMoveDown(module.id)}
              disabled={busy || index === totalModules - 1}
              className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 disabled:opacity-30"
              title="Move down"
            >
              ↓
            </button>
            <button
              onClick={() => setEditingTitle(true)}
              className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100"
            >
              Rename
            </button>
            <button
              onClick={handleDelete}
              disabled={busy}
              className="rounded border border-red-300 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
            >
              Delete
            </button>
          </div>
        )}
      </div>

      <ul className="divide-y divide-gray-100">
        {module.lessons.length === 0 && !addingLesson && (
          <li className="px-4 py-6 text-center text-sm text-gray-500">
            No lessons yet.
          </li>
        )}

        {module.lessons.map((lesson, li) => {
          const isEditing = editingLessonId === lesson.id;
          if (isEditing) {
            return (
              <li key={lesson.id}>
                <LessonForm
                  initialValues={lesson}
                  onSubmit={async (values) => {
                    await onUpdateLesson(lesson.id, values);
                    setEditingLessonId(null);
                  }}
                  onCancel={() => setEditingLessonId(null)}
                />
              </li>
            );
          }
          return (
            <LessonRow
              key={lesson.id}
              lesson={lesson}
              index={li}
              totalLessons={module.lessons.length}
              editable={editable}
              onMoveUp={() => onMoveLessonUp(module.id, lesson.id)}
              onMoveDown={() => onMoveLessonDown(module.id, lesson.id)}
              onEdit={() => setEditingLessonId(lesson.id)}
              onDelete={() => {
                if (confirm(`Delete lesson "${lesson.title}"?`)) {
                  void onDeleteLesson(lesson.id);
                }
              }}
            />
          );
        })}
      </ul>

      {editable && (
        addingLesson ? (
          <LessonForm
            onSubmit={handleCreateLesson}
            onCancel={() => setAddingLesson(false)}
          />
        ) : (
          <div className="border-t border-gray-100 px-4 py-2">
            <button
              onClick={() => setAddingLesson(true)}
              className="text-sm font-medium text-blue-600 hover:underline"
            >
              + Add lesson
            </button>
          </div>
        )
      )}
    </div>
  );
}

interface LessonRowProps {
  lesson: TeacherLesson;
  index: number;
  totalLessons: number;
  editable: boolean;
  onMoveUp: () => Promise<void>;
  onMoveDown: () => Promise<void>;
  onEdit: () => void;
  onDelete: () => void;
}

function LessonRow({
  lesson,
  index,
  totalLessons,
  editable,
  onMoveUp,
  onMoveDown,
  onEdit,
  onDelete,
}: LessonRowProps) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span className="text-gray-400 text-sm shrink-0">{LESSON_ICON[lesson.type]}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">{lesson.title}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs text-gray-500">
            {LESSON_TYPE_LABEL[lesson.type]}
          </span>
          {lesson.isPreview && (
            <span className="text-xs text-green-700 bg-green-50 px-1.5 py-0.5 rounded">
              Preview
            </span>
          )}
          {lesson.durationSeconds && (
            <span className="text-xs text-gray-400">
              {Math.ceil(lesson.durationSeconds / 60)} min
            </span>
          )}
        </div>
      </div>

      {editable && (
        <div className="flex gap-1 shrink-0">
          <button
            onClick={onMoveUp}
            disabled={index === 0}
            className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 disabled:opacity-30"
            title="Move up"
          >
            ↑
          </button>
          <button
            onClick={onMoveDown}
            disabled={index === totalLessons - 1}
            className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 disabled:opacity-30"
            title="Move down"
          >
            ↓
          </button>
          <button
            onClick={onEdit}
            className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100"
          >
            Edit
          </button>
          <button
            onClick={onDelete}
            className="rounded border border-red-300 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
          >
            Delete
          </button>
        </div>
      )}
    </li>
  );
}