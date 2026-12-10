import { useId } from 'react';
import type { TrendPoint } from '../types';

interface SparklineProps {
  data: TrendPoint[];
  height?: number;
  color?: string;
  showTotals?: boolean;
}

export function Sparkline({
  data,
  height = 80,
  color = '#3b82f6',
  showTotals = true,
}: SparklineProps) {
  const gradId = useId();

  if (data.length === 0) {
    return (
      <div className="text-xs text-gray-400" style={{ height }}>
        No data
      </div>
    );
  }

  const W = 400;
  const H = height;
  const pad = 2;
  const values = data.map((d) => d.count);
  const max = Math.max(...values, 1);
  const total = values.reduce((s, v) => s + v, 0);

  const stepX = data.length > 1 ? (W - pad * 2) / (data.length - 1) : 0;
  const points = data.map((d, i) => {
    const x = pad + i * stepX;
    const y = H - pad - (d.count / max) * (H - pad * 2);
    return { x, y };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${H - pad} L ${points[0].x} ${H - pad} Z`;

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        style={{ width: '100%', height: H, display: 'block' }}
      >
        <defs>
          <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path d={linePath} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      {showTotals && (
        <div className="flex items-center justify-between mt-1 text-xs text-gray-500">
          <span>Total: <strong className="text-gray-800">{total}</strong></span>
          <span>Peak: <strong className="text-gray-800">{max}</strong></span>
        </div>
      )}
    </div>
  );
}