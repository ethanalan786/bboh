"use client";

import { ClockDisplay } from '@/components/front-desk-role/clock-display';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const FrontDeskRoleDashboard = () => {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    // Role-based access control
    if (status === "unauthenticated") {
      router.push("/auth/login");
    } else if (status === "authenticated" && session?.user?.role === 'ADMIN') {
      router.push("/dashboard/admin");
    }
  }, [status, session, router]);

  // Loading state while checking auth
  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center bg-white text-neutral-900 dark:bg-black dark:text-neutral-100">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-neutral-300 dark:border-white border-t-transparent dark:border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-neutral-500 dark:text-neutral-400">Loading...</p>
        </div>
      </div>
    )
  }

  if (status === "unauthenticated") {
    return null
  }

  return (
    <div className="flex min-h-screen font-saprona bg-white text-neutral-900 dark:bg-black dark:text-neutral-100">
      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 items-center justify-start p-6 overflow-y-auto">
        <div className="text-center w-full max-w-7xl py-8">
          <h1 className="text-2xl font-semibold mb-2 text-neutral-900 dark:text-neutral-100">
            Welcome, {session?.user?.name?.split(' ')[0] || "User"}!
          </h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-8">
            Manage your time with the clock below
          </p>
          <ClockDisplay />
        </div>
      </div>
    </div>
  );
}

export default FrontDeskRoleDashboard
