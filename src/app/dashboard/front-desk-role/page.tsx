"use client";

import { ClockDisplay } from '@/components/front-desk-role/clock-display';
import { Button } from '@/components/ui/button';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useViewMode } from '@/hooks/use-view-mode';
import { useSearchParams } from 'next/navigation';

function FrontDeskRoleContent() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const { viewMode, setView } = useViewMode()
  const searchParams = useSearchParams()

  useEffect(() => {
    // Role-based access control
    if (status === "unauthenticated") {
      router.push("/auth/login");
    } else if (status === "authenticated" && session?.user?.role === 'ADMIN') {
      // Allow admins to view this page if they're in "view mode"
      // Check URL parameter first, then localStorage
      const viewParam = searchParams.get('view')
      const savedViewMode = localStorage.getItem("admin-view-mode")

      // If coming from view switcher with URL param, set the view mode immediately
      if (viewParam === 'front-desk') {
        localStorage.setItem("admin-view-mode", "front-desk")
        setView('front-desk')
      } else if (savedViewMode !== "front-desk") {
        router.push("/dashboard/admin");
      }
    }
  }, [status, session, router, searchParams, setView]);

  const handleBackToAdmin = () => {
    setView("admin")
    router.push("/dashboard/admin")
  }

  // Loading state while checking auth
  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center bg-background text-foreground">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-border border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  if (status === "unauthenticated") {
    return null
  }

  const isAdminViewing = session?.user?.role === 'ADMIN' && viewMode === "front-desk"

  return (
    <div className="flex min-h-screen font-saprona bg-background text-foreground">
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

          <h1 className="text-2xl font-semibold mb-2">
            {isAdminViewing ? "Front Desk View (Preview)" : `Welcome, ${session?.user?.name?.split(' ')[0] || "User"}!`}
          </h1>
          <p className="text-sm text-muted-foreground mb-8">
            {isAdminViewing ? "This is how the Front Desk interface appears to staff" : "Manage your time with the clock below"}
          </p>
          <ClockDisplay />
        </div>
      </div>
    </div>
  );
}

export default function FrontDeskRoleDashboard() {
  return (
    <Suspense fallback={
      <div className="flex h-screen items-center justify-center bg-background text-foreground">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-border border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    }>
      <FrontDeskRoleContent />
    </Suspense>
  );
}