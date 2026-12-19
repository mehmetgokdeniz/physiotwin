import type { ReactElement } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import type { UserRole } from '@physiotwin/shared';
import { useAuthStore } from '../../stores/auth.store';

export interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps): ReactElement {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);

  if (user === null || accessToken === null) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles !== undefined && !allowedRoles.includes(user.role)) {
    return (
      <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-5 text-sm">
        <h2 className="font-semibold text-red-700 dark:text-red-400">Access Denied (403)</h2>
        <p className="mt-1 text-[var(--pt-text-secondary)]">
          Your role ({user.role}) does not have permission to view this page.
        </p>
      </div>
    );
  }

  return <Outlet />;
}
