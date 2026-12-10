import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { reviewsApi } from '../../../services/apiClient';
import { StarRating } from '../../../components/StarRating';
import { ReviewCard } from './ReviewCard';
import { ReviewForm } from './ReviewForm';

interface ReviewsSectionProps {
  courseId: string;
  averageRating: number;
  reviewCount: number;
  canReview: boolean;
  myReview: { rating: number; comment: string | null } | null;
}

const PAGE_SIZE = 5;

export function ReviewsSection({
  courseId,
  averageRating,
  reviewCount,
  canReview,
  myReview,
}: ReviewsSectionProps) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['reviews', courseId, page],
    queryFn: () => reviewsApi.listForCourse(courseId, { page, limit: PAGE_SIZE }),
  });

  const items = data?.items ?? [];
  const meta = data?.meta;

  return (
    <div className="mt-12">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            {t('reviews.sectionTitle', { defaultValue: 'Reviews' })}
          </h2>
          <div className="mt-2 flex items-center gap-3">
            <StarRating value={averageRating} size="md" />
            <span className="text-sm text-gray-600">
              {averageRating.toFixed(1)}{' '}
              <span className="text-gray-400">
                · {reviewCount}{' '}
                {reviewCount === 1
                  ? t('reviews.reviewSingular', { defaultValue: 'review' })
                  : t('reviews.reviewPlural', { defaultValue: 'reviews' })}
              </span>
            </span>
          </div>
        </div>
      </div>

      {canReview && (
        <div className="mb-6">
          <ReviewForm courseId={courseId} initial={myReview} />
        </div>
      )}

      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      )}

      {!isLoading && items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">
          <p className="text-sm text-gray-600">
            {t('reviews.noReviews', {
              defaultValue: 'No reviews yet. Be the first to share your thoughts!',
            })}
          </p>
        </div>
      )}

      {items.length > 0 && (
        <>
          <div className="space-y-3">
            {items.map((r) => (
              <ReviewCard key={r.id} review={r} />
            ))}
          </div>

          {meta && meta.totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t('common.previous')}
              </button>
              <span className="text-sm text-gray-500">
                {t('catalog.page', { page: meta.page, total: meta.totalPages })}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                disabled={page === meta.totalPages}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t('common.next')}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}