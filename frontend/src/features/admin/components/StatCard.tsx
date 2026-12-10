interface StatCardProps {
  label: string;
  value: number | string;
  icon?: string;
  accent?: 'blue' | 'green' | 'yellow' | 'red' | 'gray';
  hint?: string;
}

export function StatCard({ label, value, icon, accent = 'blue', hint }: StatCardProps) {
  const accentClass = {
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    yellow: 'bg-yellow-50 text-yellow-700',
    red: 'bg-red-50 text-red-700',
    gray: 'bg-gray-100 text-gray-700',
  }[accent];

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{label}</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">{value}</p>
        </div>
        {icon && (
          <div
            className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${accentClass} text-lg`}
          >
            {icon}
          </div>
        )}
      </div>
      {hint && <p className="mt-2 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}