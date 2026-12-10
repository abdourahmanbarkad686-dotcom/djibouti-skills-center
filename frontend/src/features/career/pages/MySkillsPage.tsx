import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { studentCareerApi, skillsApi } from '../../../services/apiClient';

export function MySkillsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [selectedSkillId, setSelectedSkillId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { data: mySkills, isLoading } = useQuery({
    queryKey: ['my-skills'],
    queryFn: () => studentCareerApi.listMySkills(),
  });

  const { data: allSkills } = useQuery({
    queryKey: ['all-skills'],
    queryFn: () => skillsApi.listAll(),
  });

  const mySkillIds = new Set(mySkills?.map((s) => s.skill.id) ?? []);
  const availableToAdd = allSkills?.filter((s) => !mySkillIds.has(s.id)) ?? [];

  async function handleAdd() {
    if (!selectedSkillId) return;
    setError(null);
    try {
      await studentCareerApi.addSkill(selectedSkillId);
      await queryClient.invalidateQueries({ queryKey: ['my-skills'] });
      setSelectedSkillId('');
    } catch {
      setError(t('common.error'));
    }
  }

  async function handleRemove(skillId: string) {
    setError(null);
    try {
      await studentCareerApi.removeSkill(skillId);
      await queryClient.invalidateQueries({ queryKey: ['my-skills'] });
    } catch {
      setError(t('common.error'));
    }
  }

  const courseSkills = mySkills?.filter((s) => s.source === 'COURSE') ?? [];
  const manualSkills = mySkills?.filter((s) => s.source === 'MANUAL') ?? [];

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('careers.mySkills')}</h1>
        <p className="mt-1 text-sm text-gray-600">{t('careers.mySkillsSubtitle')}</p>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-5">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {t('careers.addSkill')}
        </label>
        <div className="flex gap-2">
          <select
            value={selectedSkillId}
            onChange={(e) => setSelectedSkillId(e.target.value)}
            className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">{t('careers.selectSkill')}</option>
            {availableToAdd.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            onClick={handleAdd}
            disabled={!selectedSkillId}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {t('common.create')}
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : mySkills && mySkills.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <p className="text-sm text-gray-600">{t('careers.noSkillsYet')}</p>
        </div>
      ) : (
        <div className="space-y-6">
          {courseSkills.length > 0 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <h2 className="text-base font-semibold text-gray-900 mb-1">
                {t('careers.fromCourses')}
              </h2>
              <p className="text-xs text-gray-500 mb-4">{t('careers.fromCoursesHint')}</p>
              <div className="flex flex-wrap gap-2">
                {courseSkills.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-full bg-blue-50 border border-blue-200 px-3 py-1.5 text-sm text-blue-700"
                  >
                    <span className="font-medium">{s.skill.name}</span>
                    {s.course && (
                      <span className="text-xs text-blue-500 ms-2">· {s.course.title}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {manualSkills.length > 0 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <h2 className="text-base font-semibold text-gray-900 mb-4">
                {t('careers.manual')}
              </h2>
              <div className="flex flex-wrap gap-2">
                {manualSkills.map((s) => (
                  <div
                    key={s.id}
                    className="inline-flex items-center gap-2 rounded-full bg-gray-50 border border-gray-200 px-3 py-1.5 text-sm text-gray-800"
                  >
                    <span className="font-medium">{s.skill.name}</span>
                    <button
                      onClick={() => handleRemove(s.skill.id)}
                      className="text-gray-400 hover:text-red-600"
                      title={t('common.delete')}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}