import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { searchApi } from '../services/apiClient';
import { useDebounce } from '../hooks/useDebounce';

const LEVEL_STYLE: Record<string, string> = {
  BEGINNER: 'bg-green-100 text-green-700',
  INTERMEDIATE: 'bg-yellow-100 text-yellow-700',
  ADVANCED: 'bg-red-100 text-red-700',
};

export function GlobalSearch() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const debouncedQ = useDebounce(q, 300);

  const { data, isFetching } = useQuery({
    queryKey: ['global-search', debouncedQ],
    queryFn: () => searchApi.query(debouncedQ),
    enabled: debouncedQ.trim().length >= 2,
    staleTime: 30_000,
  });

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
        setQ('');
      }
    }
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  function handleNavigate(to: string) {
    setOpen(false);
    setQ('');
    navigate(to);
  }

  const showDropdown =
    open && debouncedQ.trim().length >= 2 && (isFetching || data);

  const courses = data?.courses ?? [];
  const jobs = data?.jobs ?? [];
  const skills = data?.skills ?? [];
  const hasResults = courses.length + jobs.length + skills.length > 0;

  return (
    <div className="relative" ref={containerRef}>
      <div className="relative">
        <span className="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm pointer-events-none">
          🔍
        </span>
        <input
          type="text"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={t('search.placeholder', { defaultValue: 'Search courses, jobs, skills…' })}
          className="w-full rounded-lg border border-gray-300 bg-white ps-9 pe-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        {isFetching && debouncedQ.length >= 2 && (
          <span className="absolute end-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
            …
          </span>
        )}
      </div>

      {showDropdown && (
        <div className="absolute start-0 end-0 mt-1 max-h-[70vh] overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-lg z-50">
          {isFetching && !data && (
            <div className="px-4 py-3 text-sm text-gray-500">
              {t('common.loading')}
            </div>
          )}

          {!isFetching && !hasResults && (
            <div className="px-4 py-6 text-center text-sm text-gray-500">
              {t('search.noResults', { defaultValue: 'No results for "{{q}}"' , q: debouncedQ })}
            </div>
          )}

          {courses.length > 0 && (
            <div className="border-b border-gray-100 py-2">
              <p className="px-4 text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">
                {t('search.courses', { defaultValue: 'Courses' })}
              </p>
              {courses.map((c) => (
                <button
                  key={c.id}
                  onClick={() => handleNavigate(`/courses/${c.slug}`)}
                  className="w-full text-start px-4 py-2 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {c.title}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {c.category} · {c.instructor}
                      </p>
                    </div>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${
                        LEVEL_STYLE[c.level] ?? 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {t(`levels.${c.level}`)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {jobs.length > 0 && (
            <div className="border-b border-gray-100 py-2">
              <p className="px-4 text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">
                {t('search.jobs', { defaultValue: 'Jobs' })}
              </p>
              {jobs.map((j) => (
                <button
                  key={j.id}
                  onClick={() => handleNavigate(`/jobs/${j.id}`)}
                  className="w-full text-start px-4 py-2 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {j.title}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {j.company} · {j.location ?? '—'}
                      </p>
                    </div>
                    {j.isRemote && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 shrink-0">
                        {t('careers.remote')}
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          {skills.length > 0 && (
            <div className="py-2">
              <p className="px-4 text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">
                {t('search.skills', { defaultValue: 'Skills' })}
              </p>
              <div className="px-4 py-2 flex flex-wrap gap-1">
                {skills.map((s) => (
                  <Link
                    key={s.id}
                    to={`/courses?q=${encodeURIComponent(s.name)}`}
                    onClick={() => {
                      setOpen(false);
                      setQ('');
                    }}
                    className="rounded-full bg-gray-100 hover:bg-blue-50 hover:text-blue-700 px-3 py-1 text-xs text-gray-700"
                  >
                    {s.name}{' '}
                    <span className="text-gray-400">({s.courseCount})</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}