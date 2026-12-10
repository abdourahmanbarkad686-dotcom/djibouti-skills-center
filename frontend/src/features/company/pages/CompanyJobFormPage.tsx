import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { companyApi } from '../../../services/apiClient';
import type { ApiError } from '../../../types';
import axios from 'axios';

const schema = z
  .object({
    title: z.string().min(3, 'At least 3 characters').max(200),
    description: z.string().min(20, 'At least 20 characters').max(5000),
    requirements: z.string().max(3000).optional(),
    type: z.enum(['JOB', 'INTERNSHIP']),
    level: z.enum(['ENTRY', 'MID', 'SENIOR', 'LEAD']),
    location: z.string().max(200).optional(),
    isRemote: z.boolean(),
    // Stored as strings from the form; converted to numbers in onSubmit.
    salaryMin: z.string().optional(),
    salaryMax: z.string().optional(),
    currency: z.string().max(10).optional(),
    deadline: z.string().optional(),
  })
  .refine(
    (d) => {
      if (!d.salaryMin?.trim() || !d.salaryMax?.trim()) return true;
      const min = Number(d.salaryMin);
      const max = Number(d.salaryMax);
      if (Number.isNaN(min) || Number.isNaN(max)) return true;
      return min <= max;
    },
    { message: 'Min salary cannot exceed max salary', path: ['salaryMax'] },
  )
  .refine(
    (d) => !d.salaryMin?.trim() || !Number.isNaN(Number(d.salaryMin)),
    { message: 'Must be a number', path: ['salaryMin'] },
  )
  .refine(
    (d) => !d.salaryMax?.trim() || !Number.isNaN(Number(d.salaryMax)),
    { message: 'Must be a number', path: ['salaryMax'] },
  );

type Form = z.infer<typeof schema>;

export function CompanyJobFormPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  const { data: company } = useQuery({
    queryKey: ['my-company'],
    queryFn: () => companyApi.getMyCompany(),
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      description: '',
      requirements: '',
      type: 'JOB',
      level: 'MID',
      location: '',
      isRemote: false,
      salaryMin: '',
      salaryMax: '',
      currency: 'DJF',
      deadline: '',
    },
  });

  async function onSubmit(values: Form) {
    setServerError(null);

    const salaryMin = values.salaryMin?.trim()
      ? Number(values.salaryMin)
      : undefined;
    const salaryMax = values.salaryMax?.trim()
      ? Number(values.salaryMax)
      : undefined;

    try {
      await companyApi.createJob({
        title: values.title,
        description: values.description,
        requirements: values.requirements || undefined,
        type: values.type,
        level: values.level,
        location: values.location || undefined,
        isRemote: values.isRemote,
        salaryMin,
        salaryMax,
        currency: values.currency || undefined,
        deadline: values.deadline || undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ['company-jobs'] });
      navigate('/company/jobs');
    } catch (err) {
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setServerError(err.response.data.error.message);
      } else {
        setServerError(t('common.error'));
      }
    }
  }

  if (company && !company.verifiedAt) {
    return (
      <div className="max-w-2xl">
        <div className="rounded-2xl border border-yellow-200 bg-yellow-50 p-6">
          <h2 className="text-lg font-semibold text-yellow-900">
            {t('company.verificationRequired')}
          </h2>
          <p className="mt-2 text-sm text-yellow-800">
            {t('company.verificationRequiredDesc')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('company.postJob')}</h1>
        <p className="mt-1 text-sm text-gray-600">{t('company.postJobSubtitle')}</p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5 rounded-2xl border border-gray-200 bg-white p-6"
        noValidate
      >
        {serverError && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {serverError}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700">
            {t('company.jobTitle')} *
          </label>
          <input
            type="text"
            {...register('title')}
            placeholder="Frontend Developer"
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              {t('company.jobType')} *
            </label>
            <select
              {...register('type')}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
            >
              <option value="JOB">{t('careers.type_JOB')}</option>
              <option value="INTERNSHIP">{t('careers.type_INTERNSHIP')}</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              {t('company.jobLevel')} *
            </label>
            <select
              {...register('level')}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
            >
              <option value="ENTRY">{t('careers.level_ENTRY')}</option>
              <option value="MID">{t('careers.level_MID')}</option>
              <option value="SENIOR">{t('careers.level_SENIOR')}</option>
              <option value="LEAD">{t('careers.level_LEAD')}</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            {t('company.jobDescription')} *
          </label>
          <textarea
            rows={5}
            {...register('description')}
            placeholder={t('company.jobDescriptionPlaceholder')}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            {t('careers.requirements')}
          </label>
          <textarea
            rows={4}
            {...register('requirements')}
            placeholder="- 2+ years React&#10;- Strong TypeScript"
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              {t('company.jobLocation')}
            </label>
            <input
              type="text"
              {...register('location')}
              placeholder="Djibouti City"
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" {...register('isRemote')} className="rounded" />
              {t('careers.remote')}
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              {t('company.salaryMin')}
            </label>
            <input
              type="text"
              inputMode="numeric"
              {...register('salaryMin')}
              placeholder="500000"
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            {errors.salaryMin && (
              <p className="mt-1 text-xs text-red-600">{errors.salaryMin.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              {t('company.salaryMax')}
            </label>
            <input
              type="text"
              inputMode="numeric"
              {...register('salaryMax')}
              placeholder="800000"
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            {errors.salaryMax && (
              <p className="mt-1 text-xs text-red-600">{errors.salaryMax.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              {t('company.currency')}
            </label>
            <input
              type="text"
              {...register('currency')}
              placeholder="DJF"
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            {t('careers.deadline')}
          </label>
          <input
            type="date"
            {...register('deadline')}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
          <button
            type="button"
            onClick={() => navigate('/company/jobs')}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
          >
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {isSubmitting ? t('company.posting') : t('company.publishJob')}
          </button>
        </div>
      </form>
    </div>
  );
}