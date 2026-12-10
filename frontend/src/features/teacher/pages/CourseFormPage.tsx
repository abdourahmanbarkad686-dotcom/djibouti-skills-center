import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  teacherApi,
  categoriesApi,
  type CreateCoursePayload,
} from '../../../services/apiClient';
import type { ApiError } from '../../../types';
import axios from 'axios';

const formSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters').max(200),
  description: z.string().min(20, 'Description must be at least 20 characters').max(5000),
  categoryId: z.string().uuid('Please select a category'),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']),
  language: z.enum(['en', 'fr', 'ar', 'so']),
  thumbnailUrl: z.string().url('Must be a valid URL').or(z.literal('')).optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function CourseFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list(),
  });

  const { data: existing, isLoading: existingLoading } = useQuery({
    queryKey: ['teacher-course', id],
    queryFn: () => teacherApi.getCourse(id!),
    enabled: isEdit,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      description: '',
      categoryId: '',
      level: 'BEGINNER',
      language: 'en',
      thumbnailUrl: '',
    },
  });

  useEffect(() => {
    if (existing) {
      reset({
        title: existing.title,
        description: existing.description,
        categoryId: existing.category.id,
        level: existing.level,
        language: existing.language as 'en' | 'fr' | 'ar' | 'so',
        thumbnailUrl: existing.thumbnailUrl ?? '',
      });
    }
  }, [existing, reset]);

  async function onSubmit(values: FormValues) {
    setServerError(null);

    const payload: CreateCoursePayload = {
      title: values.title,
      description: values.description,
      categoryId: values.categoryId,
      level: values.level,
      language: values.language,
      thumbnailUrl: values.thumbnailUrl || undefined,
    };

    try {
      if (isEdit) {
        await teacherApi.updateCourse(id!, payload);
        await queryClient.invalidateQueries({ queryKey: ['teacher-courses'] });
        await queryClient.invalidateQueries({ queryKey: ['teacher-course', id] });
        navigate('/teacher');
      } else {
        const created = await teacherApi.createCourse(payload);
        await queryClient.invalidateQueries({ queryKey: ['teacher-courses'] });
        navigate(`/teacher/courses/${created.id}/build`);
      }
    } catch (err) {
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setServerError(err.response.data.error.message);
      } else {
        setServerError('Could not save. Please try again.');
      }
    }
  }

  if (isEdit && existingLoading) {
    return <div className="h-96 bg-gray-100 rounded-2xl animate-pulse" />;
  }

  if (isEdit && existing && existing.status !== 'DRAFT' && existing.status !== 'REJECTED') {
    return (
      <div className="max-w-2xl">
        <div className="rounded-2xl border border-yellow-200 bg-yellow-50 p-6">
          <h2 className="text-lg font-semibold text-yellow-900">
            This course cannot be edited
          </h2>
          <p className="mt-2 text-sm text-yellow-800">
            Its current status is <strong>{existing.status}</strong>. Only DRAFT or
            REJECTED courses can be edited.
          </p>
          <button
            onClick={() => navigate('/teacher')}
            className="mt-4 rounded-lg bg-yellow-600 px-4 py-2 text-sm font-medium text-white hover:bg-yellow-700"
          >
            Back to My Courses
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          {isEdit ? 'Edit course' : 'Create new course'}
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          {isEdit
            ? 'Update the course details below.'
            : 'Start with the course basics. You will add modules and lessons next.'}
        </p>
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
          <label htmlFor="title" className="block text-sm font-medium text-gray-700">
            Course title
          </label>
          <input
            id="title"
            type="text"
            {...register('title')}
            placeholder="e.g. Full Stack JavaScript Fundamentals"
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          {errors.title && (
            <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-700">
            Description
          </label>
          <textarea
            id="description"
            rows={5}
            {...register('description')}
            placeholder="What will students learn? Who is this course for?"
            className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="categoryId" className="block text-sm font-medium text-gray-700">
              Category
            </label>
            <select
              id="categoryId"
              {...register('categoryId')}
              disabled={categoriesLoading}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="">Select a category</option>
              {categories?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {errors.categoryId && (
              <p className="mt-1 text-xs text-red-600">{errors.categoryId.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="level" className="block text-sm font-medium text-gray-700">
              Level
            </label>
            <select
              id="level"
              {...register('level')}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="language" className="block text-sm font-medium text-gray-700">
              Language
            </label>
            <select
              id="language"
              {...register('language')}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="en">English</option>
              <option value="fr">Français</option>
              <option value="ar">العربية</option>
              <option value="so">Somali</option>
            </select>
          </div>

          <div>
            <label htmlFor="thumbnailUrl" className="block text-sm font-medium text-gray-700">
              Thumbnail URL <span className="text-gray-400">(optional)</span>
            </label>
            <input
              id="thumbnailUrl"
              type="url"
              {...register('thumbnailUrl')}
              placeholder="https://..."
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            {errors.thumbnailUrl && (
              <p className="mt-1 text-xs text-red-600">{errors.thumbnailUrl.message}</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100">
          <button
            type="button"
            onClick={() => navigate('/teacher')}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting
              ? 'Saving...'
              : isEdit
                ? 'Save changes'
                : 'Create and add content'}
          </button>
        </div>
      </form>
    </div>
  );
}