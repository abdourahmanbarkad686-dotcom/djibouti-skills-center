import { useState } from 'react';

interface StarRatingProps {
  value: number;
  onChange?: (value: number) => void;
  size?: 'sm' | 'md' | 'lg';
  showValue?: boolean;
  reviewCount?: number;
}

const SIZE: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'text-sm',
  md: 'text-lg',
  lg: 'text-2xl',
};

export function StarRating({
  value,
  onChange,
  size = 'md',
  showValue = false,
  reviewCount,
}: StarRatingProps) {
  const [hover, setHover] = useState<number | null>(null);
  const interactive = !!onChange;
  const display = hover ?? value;

  return (
    <div className="inline-flex items-center gap-1">
      <div className={`flex ${SIZE[size]} leading-none`}>
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = display >= star - 0.25;
          const half = !filled && display >= star - 0.75;

          if (interactive) {
            return (
              <button
                key={star}
                type="button"
                onClick={() => onChange(star)}
                onMouseEnter={() => setHover(star)}
                onMouseLeave={() => setHover(null)}
                className="text-yellow-400 transition-colors"
                aria-label={`${star} star${star === 1 ? '' : 's'}`}
              >
                {filled ? '★' : half ? '★' : '☆'}
              </button>
            );
          }
          return (
            <span key={star} className="text-yellow-400">
              {filled ? '★' : half ? '★' : '☆'}
            </span>
          );
        })}
      </div>
      {showValue && (
        <span className="text-sm text-gray-600">
          {value.toFixed(1)}
          {reviewCount != null && (
            <span className="text-gray-400"> ({reviewCount})</span>
          )}
        </span>
      )}
    </div>
  );
}