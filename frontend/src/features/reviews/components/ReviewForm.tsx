import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { reviewsApi } from '../../../services/apiClient';
import { StarRating } from '../../../components/StarRating';
import type { ApiError } from '../../../types';
import axios from 'axios';

interface ReviewFormProps {
  courseId: string;
  initial?: { rating: number; comment: string | null } | null;
  onSuccess?: () => void;
}

export function ReviewForm({ courseId, initial, onSuccess }: ReviewFormProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [comment, setComment] = useState(initial?.comment ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    if (rating === 0) {
      setError(t('reviews.ratingRequired', { defaultValue: 'Please select a rating.' }));
      return;
    }
    setSubmitting(true);
    try {
      await reviewsApi.createOrUpdate(courseId, {
        rating,
        comment: comment.trim() || undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ['reviews', courseId] });
      await queryClient.invalidateQueries({ queryKey: ['course'] });
      await queryClient.invalidateQueries({ queryKey: ['courses'] });
      setSuccess(true);
      onSuccess?.();
    } catch (err) {
      if (axios.isAxiosError<ApiError>(err) && err.response?.data?.error) {
        setError(err.response.data.error.message);
      } else {
        setError(t('common.error'));
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!initial) return;
    if (!confirm(t('reviews.deleteConfirm', { defaultValue: 'Delete your review?' }))) return;
    setError(null);
    setSubmitting(true);
    try {
      const list = await reviewsApi.listForCourse(courseId, { page: 1, limit: 1 });
      const mine = list.items.find((r) => r.rating === initial.rating);
      if (mine) {
        await reviewsApi.deleteOwn(mine.id);
      }
      await queryClient.invalidateQueries({ queryKey: ['reviews', courseId] });
      await queryClient.invalidateQueries({ queryKey: ['course'] });
      await queryClient.invalidateQueries({ queryKey: ['courses'] });
      onSuccess?.();
    } catch {
      setError(t('common.error'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-gray-200 bg-white p-5"
      noValidate
    >
      <h3 className="text-base font-semibold text-gray-900 mb-3">
        {initial
          ? t('reviews.editTitle', { defaultValue: 'Your review' })
          : t('reviews.writeTitle', { defaultValue: 'Write a review' })}
      </h3>

      {error && (
        <div className="mb-3 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-3 rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-700">
          {t('reviews.saved', { defaultValue: 'Review saved.' })}
        </div>
      )}

      <div className="mb-3">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('reviews.rating', { defaultValue: 'Rating' })}
        </label>
        <StarRating value={rating} onChange={setRating} size="lg" />
      </div>

      <div className="mb-3">
        <label htmlFor="review-comment" className="block text-sm font-medium text-gray-700 mb-1">
          {t('reviews.comment', { defaultValue: 'Comment' })}{' '}
          <span className="text-gray-400">({t('common.optional')})</span>
        </label>
        <textarea
          id="review-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={4}
          maxLength={2000}
          placeholder={t('reviews.commentPlaceholder', {
            defaultValue: 'What did you like or dislike about this course?',
          })}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        <p className="mt-1 text-xs text-gray-400">
          {comment.length}/2000
        </p>
      </div>

      <div className="flex justify-end gap-2">
        {initial && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={submitting}
            className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            {t('common.delete')}
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {submitting
            ? t('common.loading')
            : initial
              ? t('reviews.update', { defaultValue: 'Update review' })
              : t('reviews.submit', { defaultValue: 'Submit review' })}
        </button>
      </div>
    </form>
  );
}