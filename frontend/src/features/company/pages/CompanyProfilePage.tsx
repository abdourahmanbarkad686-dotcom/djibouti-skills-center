import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { companyApi } from '../../../services/apiClient';
import type { ApiError } from '../../../types';
import axios from 'axios';

const schema = z.object({
  name: z.string().min(2, 'At least 2 characters').max(200),
  description: z.string().max(3000).optional(),
  logoUrl: z.string().url('Must be a valid URL').or(z.literal('')).optional(),
  website: z.string().url('Must be a valid URL').or(z.literal('')).optional(),
  industry: z.string().max(100).optional(),
  size: z.enum(['1-10', '11-50', '51-200', '201-500', '500+']).optional(),
  location: z.string().max(200).optional(),
});

type Form = z.infer<typeof schema>;

export function CompanyProfilePage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [success, setSuccess] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const { data: company, isLoading } = useQuery({
    queryKey: ['my-company'],
    queryFn: () => companyApi.getMyCompany(),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      description: '',
      logoUrl: '',
      website: '',
      industry: '',
      size: undefined,
      location: '',
    },
  });

  useEffect(() => {
    if (company) {
      reset({
        name: company.name,
        description: company.description ?? '',
        logoUrl: company.logoUrl ?? '',
        website: company.website ?? '',
        industry: company.industry ?? '',
        size: (company.size ?? undefined) as Form['size'],
        location: company.location ?? '',
      });
    }
  }, [company, reset]);

  async function onSubmit(values: Form) {
    setServerError(null);
    setSuccess(null);
    try {
      await companyApi.upsertProfile({
        name: values.name,
        description: values.description || undefined,
        logoUrl: values.logoUrl || undefined,
        website: values.website || undefined,
        industry: values.industry || undefined,
        size: values.size,
        location: values.location || undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ['my-company'] });
      setSuccess(t('company.profileSaved'));
    } catch (err) {
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setServerError(err.response.data.error.message);
      } else {
        setServerError(t('common.error'));
      }
    }
  }

  if (isLoading) {
    return <div className="h-96 bg-gray-100 rounded-2xl animate-pulse" />;
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('company.profile')}</h1>
        <p className="mt-1 text-sm text-gray-600">{t('company.profileSubtitle')}</p>
      </div>

      {company?.verifiedAt && (
        <div className="mb-4 rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800">
          ✓ {t('company.verified')}
        </div>
      )}

      {company && !company.verifiedAt && !company.rejectionReason && (
        <div className="mb-4 rounded-lg bg-yellow-50 border border-yellow-200 px-4 py-3 text-sm text-yellow-800">
          {t('company.pendingVerification')}
        </div>
      )}

      {company?.rejectionReason && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
          <strong>{t('company.rejectedByAdmin')}</strong> {company.rejectionReason}
        </div>
      )}

      {serverError && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {serverError}
        </div>
      )}
      {success && (
        <div className="mb-4 rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5 rounded-2xl border border-gray-200 bg-white p-6"
        noValidate
      >
        <div>
          <label className="block text-sm font-medium text-gray-700">
            {t('company.name')} *
          </label>
          <input
            type="text"
            {...register('name')}
            placeholder="Tech Corp Djibouti"
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            {t('company.description')}
          </label>
          <textarea
            rows={4}
            {...register('description')}
            placeholder={t('company.descriptionPlaceholder')}
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              {t('company.industry')}
            </label>
            <input
              type="text"
              {...register('industry')}
              placeholder="Software"
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              {t('company.size')}
            </label>
            <select
              {...register('size')}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
            >
              <option value="">{t('company.sizeSelect')}</option>
              <option value="1-10">1-10</option>
              <option value="11-50">11-50</option>
              <option value="51-200">51-200</option>
              <option value="201-500">201-500</option>
              <option value="500+">500+</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            {t('company.location')}
          </label>
          <input
            type="text"
            {...register('location')}
            placeholder="Djibouti City, Djibouti"
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            {t('company.website')}
          </label>
          <input
            type="url"
            {...register('website')}
            placeholder="https://yourcompany.com"
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          {errors.website && (
            <p className="mt-1 text-xs text-red-600">{errors.website.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">
            {t('company.logoUrl')}{' '}
            <span className="text-gray-400">({t('common.optional')})</span>
          </label>
          <input
            type="url"
            {...register('logoUrl')}
            placeholder="https://..."
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          {errors.logoUrl && (
            <p className="mt-1 text-xs text-red-600">{errors.logoUrl.message}</p>
          )}
        </div>

        <div className="flex justify-end pt-3 border-t border-gray-100">
          <button
            type="submit"
            disabled={isSubmitting || !isDirty}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? t('common.loading') : t('company.saveProfile')}
          </button>
        </div>
      </form>
    </div>
  );
}