import React from 'react';
import { Navigate } from 'react-router-dom';
import useCurrentUser from '@/hooks/useCurrentUser';
import SuperAdminLayout from '@/components/SuperAdminLayout';

export default function SuperAdminRoute() {
  const { user, isLoading } = useCurrentUser();

  if (isLoading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user?.is_platform_admin) {
    return <Navigate to="/" replace />;
  }

  return <SuperAdminLayout />;
}