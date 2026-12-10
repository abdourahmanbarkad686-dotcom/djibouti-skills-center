import { useAuthStore } from '../store/authStore';

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">
        Welcome{user ? `, ${user.fullName.split(' ')[0]}` : ''}!
      </h1>
      <p className="mt-2 text-sm text-gray-600">
        Your dashboard is under construction. In Phase 4 you&apos;ll see your courses here.
      </p>
    </div>
  );
}