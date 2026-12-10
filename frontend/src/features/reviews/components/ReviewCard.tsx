import { useTranslation } from 'react-i18next';
import { StarRating } from '../../../components/StarRating';
import type { Review } from '../../../types';

function formatDate(iso: string, locale: string): string {
  return new Date(iso).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function ReviewCard({ review }: { review: Review }) {
  const { i18n } = useTranslation();

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4">
      <div className="flex items-start gap-3">
        <div className="h-9 w-9 shrink-0 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-semibold">
          {review.user.fullName.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-medium text-gray-900">{review.user.fullName}</p>
            <span className="text-xs text-gray-400">·</span>
            <span className="text-xs text-gray-500">
              {formatDate(review.createdAt, i18n.language)}
            </span>
          </div>
          <div className="mt-1">
            <StarRating value={review.rating} size="sm" />
          </div>
          {review.comment && (
            <p className="mt-2 text-sm text-gray-700 whitespace-pre-line">
              {review.comment}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}