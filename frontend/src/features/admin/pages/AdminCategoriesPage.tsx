import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../../services/apiClient';
import type { AdminCategory, ApiError } from '../../../types';
import axios from 'axios';

export function AdminCategoriesPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => adminApi.listCategories(),
  });

  function handleError(err: unknown) {
    if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
      setError(err.response.data.error.message);
    } else {
      setError(t('admin.categoriesPage.failedToLoad'));
    }
  }

  async function handleCreate() {
    if (newName.trim().length < 2) {
      setError(t('admin.categoriesPage.errorNameTooShort'));
      return;
    }
    setError(null);
    try {
      await adminApi.createCategory({ name: newName.trim(), description: newDesc.trim() || undefined });
      await queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      await queryClient.invalidateQueries({ queryKey: ['categories'] });
      setNewName(''); setNewDesc(''); setCreating(false);
    } catch (err) { handleError(err); }
  }

  async function handleUpdate(id: string) {
    if (editName.trim().length < 2) {
      setError(t('admin.categoriesPage.errorNameTooShort'));
      return;
    }
    setError(null);
    setBusyId(id);
    try {
      await adminApi.updateCategory(id, { name: editName.trim(), description: editDesc.trim() || undefined });
      await queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      await queryClient.invalidateQueries({ queryKey: ['categories'] });
      setEditingId(null);
    } catch (err) { handleError(err); }
    finally { setBusyId(null); }
  }

  async function handleDelete(cat: AdminCategory) {
    if (!confirm(t('admin.categoriesPage.deleteConfirm', { name: cat.name }))) return;
    setError(null);
    setBusyId(cat.id);
    try {
      await adminApi.deleteCategory(cat.id);
      await queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      await queryClient.invalidateQueries({ queryKey: ['categories'] });
    } catch (err) { handleError(err); }
    finally { setBusyId(null); }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('admin.categoriesPage.title')}</h1>
          <p className="mt-1 text-sm text-gray-600">{t('admin.categoriesPage.subtitle')}</p>
        </div>
        <button
          onClick={() => setCreating((v) => !v)}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          {creating ? t('admin.categoriesPage.cancel') : t('admin.categoriesPage.newCategory')}
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {creating && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700">{t('admin.categoriesPage.name')}</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Cloud Computing"
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">{t('admin.categoriesPage.description')}</label>
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder={t('admin.categoriesPage.descriptionPlaceholder')}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => { setCreating(false); setNewName(''); setNewDesc(''); }}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
            >
              {t('admin.categoriesPage.cancel')}
            </button>
            <button
              onClick={handleCreate}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              {t('admin.categoriesPage.create')}
            </button>
          </div>
        </div>
      )}

      {isLoading && (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />)}
        </div>
      )}

      {isError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {t('admin.categoriesPage.failedToLoad')}
        </div>
      )}

      {data && (
        <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
          <ul className="divide-y divide-gray-100">
            {data.map((cat) => {
              const isEditing = editingId === cat.id;
              const busy = busyId === cat.id;
              const countLabel = cat.courseCount === 1
                ? t('admin.categoriesPage.coursesCount', { count: cat.courseCount })
                : t('admin.categoriesPage.coursesCount_plural', { count: cat.courseCount });

              return (
                <li key={cat.id} className="p-4">
                  {isEditing ? (
                    <div className="space-y-3">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="block w-full rounded border border-gray-300 px-3 py-1.5 text-sm"
                        autoFocus
                      />
                      <input
                        type="text"
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        placeholder={t('admin.categoriesPage.description')}
                        className="block w-full rounded border border-gray-300 px-3 py-1.5 text-sm"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setEditingId(null)}
                          className="rounded border border-gray-300 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100"
                        >
                          {t('admin.categoriesPage.cancel')}
                        </button>
                        <button
                          onClick={() => handleUpdate(cat.id)}
                          disabled={busy}
                          className="rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                          {busy ? t('admin.categoriesPage.saving') : t('admin.categoriesPage.save')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-semibold text-gray-900">{cat.name}</h3>
                          <span className="text-xs text-gray-500">/{cat.slug}</span>
                          <span className="text-xs rounded-full bg-gray-100 text-gray-700 px-2 py-0.5">{countLabel}</span>
                        </div>
                        {cat.description && (
                          <p className="mt-1 text-sm text-gray-600">{cat.description}</p>
                        )}
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <button
                          onClick={() => {
                            setEditingId(cat.id);
                            setEditName(cat.name);
                            setEditDesc(cat.description ?? '');
                            setError(null);
                          }}
                          disabled={busy}
                          className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100"
                        >
                          {t('admin.categoriesPage.edit')}
                        </button>
                        <button
                          onClick={() => handleDelete(cat)}
                          disabled={busy || cat.courseCount > 0}
                          title={cat.courseCount > 0 ? t('admin.categoriesPage.cannotDeleteInUse', { count: cat.courseCount }) : t('admin.categoriesPage.delete')}
                          className="rounded border border-red-300 px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          {t('admin.categoriesPage.delete')}
                        </button>
                      </div>
                    </div>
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