interface BarItem {
  label: string;
  value: number;
}

interface BarChartProps {
  data: BarItem[];
  color?: string;
  valueSuffix?: string;
}

export function BarChart({ data, color = '#3b82f6', valueSuffix = '' }: BarChartProps) {
  if (data.length === 0) {
    return <div className="text-xs text-gray-400">No data</div>;
  }

  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="space-y-3">
      {data.map((item) => {
        const pct = (item.value / max) * 100;
        return (
          <div key={item.label}>
            <div className="flex items-center justify-between mb-1 text-sm">
              <span className="text-gray-700 truncate">{item.label}</span>
              <span className="font-medium text-gray-900 shrink-0 ms-2">
                {item.value}
                {valueSuffix}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${pct}%`, backgroundColor: color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}