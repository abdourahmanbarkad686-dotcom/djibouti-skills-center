import { useTranslation } from 'react-i18next';
import type { CourseLevel } from '../../../types';

export interface FilterState {
  q: string;
  category: string;
  level: '' | CourseLevel;
  language: string;
}

interface CourseFiltersProps {
  value: FilterState;
  onChange: (next: FilterState) => void;
}

export function CourseFilters({ value, onChange }: CourseFiltersProps) {
  const { t } = useTranslation();

  function update<K extends keyof FilterState>(key: K, v: FilterState[K]) {
    onChange({ ...value, [key]: v });
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
      <div className="md:col-span-2">
        <label htmlFor="search" className="sr-only">
          {t('common.search')}
        </label>
        <input
          id="search"
          type="text"
          value={value.q}
          onChange={(e) => update('q', e.target.value)}
          placeholder={t('catalog.searchPlaceholder')}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      <div>
        <label htmlFor="level" className="sr-only">
          {t('course.level')}
        </label>
        <select
          id="level"
          value={value.level}
          onChange={(e) => update('level', e.target.value as FilterState['level'])}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
        >
          <option value="">{t('catalog.allLevels')}</option>
          <option value="BEGINNER">{t('levels.BEGINNER')}</option>
          <option value="INTERMEDIATE">{t('levels.INTERMEDIATE')}</option>
          <option value="ADVANCED">{t('levels.ADVANCED')}</option>
        </select>
      </div>

      <div>
        <label htmlFor="language" className="sr-only">
          {t('course.language')}
        </label>
        <select
          id="language"
          value={value.language}
          onChange={(e) => update('language', e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
        >
          <option value="">{t('catalog.allLanguages')}</option>
          <option value="en">English</option>
          <option value="fr">Français</option>
          <option value="ar">العربية</option>
          <option value="so">Somali</option>
        </select>
      </div>
    </div>
  );
}