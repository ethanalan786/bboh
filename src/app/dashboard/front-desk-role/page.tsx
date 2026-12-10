"use client";

import { ClockDisplay } from '@/components/front-desk-role/clock-display';
import { Button } from '@/components/ui/button';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useViewMode } from '@/hooks/use-view-mode';

const FrontDeskRoleDashboard = () => {
  const { data: session, status } = useSession()
  const router = useRouter()
  const { viewMode, setView } = useViewMode()

  useEffect(() => {
    // Role-based access control
    if (status === "unauthenticated") {
      router.push("/auth/login");
    } else if (status === "authenticated" && session?.user?.role === 'ADMIN') {
      // Allow admins to view this page if they're in "view mode" (check localStorage directly)
      const savedViewMode = localStorage.getItem("admin-view-mode")
      if (savedViewMode !== "front-desk") {
        router.push("/dashboard/admin");
      }
    }
  }, [status, session, router]);

  const handleBackToAdmin = () => {
    setView("admin")
    router.push("/dashboard/admin")
  }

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

  const isAdminViewing = session?.user?.role === 'ADMIN' && viewMode === "front-desk"

  return (
    <div className="flex min-h-screen font-saprona bg-white text-neutral-900 dark:bg-black dark:text-neutral-100">
      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 items-center justify-start p-6 overflow-y-auto">
        <div className="text-center w-full max-w-7xl py-8">
          {/* Back to Admin button for preview mode */}
          {isAdminViewing && (
            <div className="mb-6 flex justify-center">
              <Button
                onClick={handleBackToAdmin}
                variant="outline"
                className="gap-2 border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-400 dark:hover:bg-amber-950/30"
              >
                <ArrowLeft size={16} />
                Back to Admin View
              </Button>
            </div>
          )}

          <h1 className="text-2xl font-semibold mb-2 text-neutral-900 dark:text-neutral-100">
            {isAdminViewing ? "Front Desk View (Preview)" : `Welcome, ${session?.user?.name?.split(' ')[0] || "User"}!`}
          </h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-8">
            {isAdminViewing ? "This is how the Front Desk interface appears to staff" : "Manage your time with the clock below"}
          </p>
          <ClockDisplay />
        </div>
      </div>
    </div>
  );
}

export default FrontDeskRoleDashboard