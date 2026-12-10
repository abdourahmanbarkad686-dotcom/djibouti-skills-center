interface DonutItem {
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  data: DonutItem[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
}

export function DonutChart({
  data,
  size = 160,
  thickness = 22,
  centerLabel,
}: DonutChartProps) {
  const total = data.reduce((s, d) => s + d.value, 0);

  if (total === 0) {
    return (
      <div className="text-xs text-gray-400" style={{ width: size }}>
        No data
      </div>
    );
  }

  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex items-center gap-6 flex-wrap">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          {data.map((item) => {
            const fraction = item.value / total;
            const dash = fraction * circumference;
            const gap = circumference - dash;
            const thisOffset = offset;
            offset += dash;
            return (
              <circle
                key={item.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth={thickness}
                strokeDasharray={`${dash} ${gap}`}
                strokeDashoffset={-thisOffset}
                strokeLinecap="butt"
              />
            );
          })}
        </svg>
        {centerLabel && (
          <div className="absolute inset-0 flex items-center justify-center flex-col">
            <span className="text-2xl font-bold text-gray-900">{total}</span>
            <span className="text-xs text-gray-500">{centerLabel}</span>
          </div>
        )}
      </div>
      <ul className="space-y-1.5 text-sm">
        {data.map((item) => (
          <li key={item.label} className="flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-full shrink-0"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-gray-700">{item.label}</span>
            <span className="font-medium text-gray-900">{item.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}