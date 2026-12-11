import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../../services/apiClient';
import type { AdminSkill, ApiError } from '../../../types';
import axios from 'axios';

export function AdminSkillsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-skills'],
    queryFn: () => adminApi.listSkills(),
  });

  function handleError(err: unknown) {
    if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
      setError(err.response.data.error.message);
    } else {
      setError(t('admin.skillsPage.failedToLoad'));
    }
  }

  async function handleCreate() {
    if (newName.trim().length < 1) {
      setError(t('admin.skillsPage.errorNameRequired'));
      return;
    }
    setError(null);
    try {
      await adminApi.createSkill({ name: newName.trim() });
      await queryClient.invalidateQueries({ queryKey: ['admin-skills'] });
      setNewName('');
    } catch (err) { handleError(err); }
  }

  async function handleUpdate(id: string) {
    if (editName.trim().length < 1) {
      setError(t('admin.skillsPage.errorNameRequired'));
      return;
    }
    setError(null);
    setBusyId(id);
    try {
      await adminApi.updateSkill(id, { name: editName.trim() });
      await queryClient.invalidateQueries({ queryKey: ['admin-skills'] });
      setEditingId(null);
    } catch (err) { handleError(err); }
    finally { setBusyId(null); }
  }

  async function handleDelete(skill: AdminSkill) {
    if (!confirm(t('admin.skillsPage.deleteConfirm', { name: skill.name }))) return;
    setError(null);
    setBusyId(skill.id);
    try {
      await adminApi.deleteSkill(skill.id);
      await queryClient.invalidateQueries({ queryKey: ['admin-skills'] });
    } catch (err) { handleError(err); }
    finally { setBusyId(null); }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('admin.skillsPage.title')}</h1>
        <p className="mt-1 text-sm text-gray-600">{t('admin.skillsPage.subtitle')}</p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <div className="flex gap-2">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') void handleCreate(); }}
          placeholder={t('admin.skillsPage.addPlaceholder')}
          className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        <button
          onClick={handleCreate}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          {t('admin.skillsPage.add')}
        </button>
      </div>

      {isLoading && (
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-12 bg-gray-100 rounded-lg animate-pulse" />)}
        </div>
      )}

      {isError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {t('admin.skillsPage.failedToLoad')}
        </div>
      )}

      {data && (
        <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
          <ul className="divide-y divide-gray-100">
            {data.map((skill) => {
              const isEditing = editingId === skill.id;
              const busy = busyId === skill.id;
              const countLabel = skill.courseCount === 1
                ? t('admin.skillsPage.coursesCount', { count: skill.courseCount })
                : t('admin.skillsPage.coursesCount_plural', { count: skill.courseCount });

              return (
                <li key={skill.id} className="flex items-center gap-3 px-4 py-3">
                  {isEditing ? (
                    <>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="flex-1 rounded border border-gray-300 px-2 py-1 text-sm"
                        autoFocus
                      />
                      <button
                        onClick={() => handleUpdate(skill.id)}
                        disabled={busy}
                        className="rounded bg-blue-600 px-2 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        {t('admin.skillsPage.save')}
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-700"
                      >
                        {t('admin.skillsPage.cancel')}
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-medium text-gray-900">{skill.name}</span>
                        <span className="ms-2 text-xs text-gray-400">/{skill.slug}</span>
                      </div>
                      <span className="text-xs rounded-full bg-gray-100 text-gray-700 px-2 py-0.5 shrink-0">
                        {countLabel}
                      </span>
                      <button
                        onClick={() => { setEditingId(skill.id); setEditName(skill.name); setError(null); }}
                        disabled={busy}
                        className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 shrink-0"
                      >
                        {t('admin.skillsPage.rename')}
                      </button>
                      <button
                        onClick={() => handleDelete(skill)}
                        disabled={busy || skill.courseCount > 0}
                        title={skill.courseCount > 0 ? t('admin.skillsPage.cannotDeleteInUse', { count: skill.courseCount }) : t('admin.skillsPage.delete')}
                        className="rounded border border-red-300 px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
                      >
                        {t('admin.skillsPage.delete')}
                      </button>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}