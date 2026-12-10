import type { CourseStatus } from '../../../types';

const STATUS_STYLE: Record<CourseStatus, { label: string; className: string }> = {
  DRAFT: { label: 'Draft', className: 'bg-gray-100 text-gray-700' },
  PENDING_REVIEW: { label: 'Pending review', className: 'bg-yellow-100 text-yellow-800' },
  APPROVED: { label: 'Approved', className: 'bg-blue-100 text-blue-800' },
  PUBLISHED: { label: 'Published', className: 'bg-green-100 text-green-800' },
  REJECTED: { label: 'Rejected', className: 'bg-red-100 text-red-800' },
  ARCHIVED: { label: 'Archived', className: 'bg-slate-100 text-slate-700' },
};

export function CourseStatusBadge({ status }: { status: CourseStatus }) {
  const s = STATUS_STYLE[status];
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${s.className}`}>
      {s.label}
    </span>
  );
}