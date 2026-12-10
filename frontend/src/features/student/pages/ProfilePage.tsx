import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { studentApi } from '../../../services/apiClient';
import { useAuthStore } from '../../../store/authStore';
import type { ApiError } from '../../../types';
import axios from 'axios';

const AVAILABLE_LANGUAGES = ['Somali', 'Afar', 'Arabic', 'French', 'English'] as const;

const urlOrEmpty = z.string().url('Must be a valid URL').or(z.literal(''));

const profileSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters').max(120),
  bio: z.string().max(2000, 'Bio must be 2000 characters or less'),
  careerGoal: z.string().max(500, 'Career goal must be 500 characters or less'),
  languages: z.array(z.string()),
  github: urlOrEmpty,
  linkedin: urlOrEmpty,
  portfolio: urlOrEmpty,
  cvUrl: urlOrEmpty,
});

type ProfileForm = z.infer<typeof profileSchema>;

export function ProfilePage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: () => studentApi.getProfile(),
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: '',
      bio: '',
      careerGoal: '',
      languages: [],
      github: '',
      linkedin: '',
      portfolio: '',
      cvUrl: '',
    },
  });

  useEffect(() => {
    if (data) {
      reset({
        fullName: data.user.fullName,
        bio: data.profile.bio ?? '',
        careerGoal: data.profile.careerGoal ?? '',
        languages: data.profile.languages ?? [],
        github: data.profile.links?.github ?? '',
        linkedin: data.profile.links?.linkedin ?? '',
        portfolio: data.profile.links?.portfolio ?? '',
        cvUrl: data.profile.cvUrl ?? '',
      });
    }
  }, [data, reset]);

  const selectedLanguages = watch('languages');

  function toggleLanguage(lang: string) {
    const current = selectedLanguages || [];
    const next = current.includes(lang)
      ? current.filter((l) => l !== lang)
      : [...current, lang];
    setValue('languages', next, { shouldDirty: true });
  }

  async function onSubmit(values: ProfileForm) {
    setServerError(null);
    setSuccessMessage(null);

    try {
      const result = await studentApi.updateProfile({
        fullName: values.fullName,
        bio: values.bio,
        careerGoal: values.careerGoal,
        languages: values.languages,
        links: {
          github: values.github || undefined,
          linkedin: values.linkedin || undefined,
          portfolio: values.portfolio || undefined,
        },
        cvUrl: values.cvUrl,
      });

      if (currentUser) {
        useAuthStore.setState({
          user: { ...currentUser, fullName: result.user.fullName },
        });
      }

      await queryClient.invalidateQueries({ queryKey: ['profile'] });
      reset({
        fullName: result.user.fullName,
        bio: result.profile.bio ?? '',
        careerGoal: result.profile.careerGoal ?? '',
        languages: result.profile.languages ?? [],
        github: result.profile.links?.github ?? '',
        linkedin: result.profile.links?.linkedin ?? '',
        portfolio: result.profile.links?.portfolio ?? '',
        cvUrl: result.profile.cvUrl ?? '',
      });

      setSuccessMessage(t('profile.updatedSuccess'));
    } catch (err) {
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setServerError(err.response.data.error.message);
      } else {
        setServerError(t('common.error'));
      }
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-3xl space-y-4">
        <div className="h-8 w-48 bg-gray-200 rounded animate-pulse" />
        <div className="h-96 bg-gray-100 rounded-2xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('profile.title')}</h1>
        <p className="mt-1 text-sm text-gray-600">{t('profile.subtitle')}</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <div className="rounded-2xl border border-gray-200 bg-white p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-4">
            {t('profile.account')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                {t('profile.email')}
              </label>
              <input
                type="email"
                value={data?.user.email ?? ''}
                readOnly
                disabled
                className="mt-1 block w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500"
              />
              <p className="mt-1 text-xs text-gray-500">{t('profile.emailLocked')}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                {t('profile.role')}
              </label>
              <input
                type="text"
                value={data?.user.role ?? ''}
                readOnly
                disabled
                className="mt-1 block w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500 capitalize"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-gray-900">
            {t('profile.personalInfo')}
          </h2>

          <div>
            <label htmlFor="fullName" className="block text-sm font-medium text-gray-700">
              {t('profile.fullName')}
            </label>
            <input
              id="fullName"
              type="text"
              {...register('fullName')}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="bio" className="block text-sm font-medium text-gray-700">
              {t('profile.bio')}
            </label>
            <textarea
              id="bio"
              rows={4}
              {...register('bio')}
              placeholder={t('profile.bioPlaceholder')}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            {errors.bio && <p className="mt-1 text-xs text-red-600">{errors.bio.message}</p>}
          </div>

          <div>
            <label htmlFor="careerGoal" className="block text-sm font-medium text-gray-700">
              {t('profile.careerGoal')}
            </label>
            <input
              id="careerGoal"
              type="text"
              {...register('careerGoal')}
              placeholder={t('profile.careerGoalPlaceholder')}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            {errors.careerGoal && (
              <p className="mt-1 text-xs text-red-600">{errors.careerGoal.message}</p>
            )}
          </div>

          <div>
            <span className="block text-sm font-medium text-gray-700">
              {t('profile.languages')}
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {AVAILABLE_LANGUAGES.map((lang) => {
                const active = selectedLanguages?.includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => toggleLanguage(lang)}
                    className={`rounded-full px-3 py-1.5 text-sm font-medium border transition-colors ${
                      active
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-gray-900">{t('profile.links')}</h2>

          <div>
            <label htmlFor="github" className="block text-sm font-medium text-gray-700">
              {t('profile.github')}
            </label>
            <input
              id="github"
              type="url"
              {...register('github')}
              placeholder="https://github.com/your-handle"
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            {errors.github && <p className="mt-1 text-xs text-red-600">{errors.github.message}</p>}
          </div>

          <div>
            <label htmlFor="linkedin" className="block text-sm font-medium text-gray-700">
              {t('profile.linkedin')}
            </label>
            <input
              id="linkedin"
              type="url"
              {...register('linkedin')}
              placeholder="https://linkedin.com/in/your-handle"
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            {errors.linkedin && (
              <p className="mt-1 text-xs text-red-600">{errors.linkedin.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="portfolio" className="block text-sm font-medium text-gray-700">
              {t('profile.portfolio')}
            </label>
            <input
              id="portfolio"
              type="url"
              {...register('portfolio')}
              placeholder="https://your-portfolio.com"
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            {errors.portfolio && (
              <p className="mt-1 text-xs text-red-600">{errors.portfolio.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="cvUrl" className="block text-sm font-medium text-gray-700">
              {t('profile.cvUrl')}
            </label>
            <input
              id="cvUrl"
              type="url"
              {...register('cvUrl')}
              placeholder="https://drive.google.com/..."
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            {errors.cvUrl && <p className="mt-1 text-xs text-red-600">{errors.cvUrl.message}</p>}
          </div>
        </div>

        {serverError && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {serverError}
          </div>
        )}
        {successMessage && (
          <div className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
            {successMessage}
          </div>
        )}

        <div className="flex items-center justify-end gap-3">
          <button
            type="submit"
            disabled={isSubmitting || !isDirty}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? t('profile.saving') : t('profile.saveChanges')}
          </button>
        </div>
      </form>
    </div>
  );
}