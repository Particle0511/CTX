'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthToken } from '@/lib/auth';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  const token = getAuthToken();
  const authorized = !!token;

  useEffect(() => {
    if (!authorized) {
      router.push('/login');
    }
  }, [authorized, router]);

  if (!authorized) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-blue-500 animate-spin text-4xl">⌛</div>
      </div>
    );
  }

  return <>{children}</>;
}
