"use client";

import FdrSidebar from '@/components/front-desk-role/fdr-sidebar';
import FDRProfileDropdown from '@/components/front-desk-role/fdr-profile-dropdown';
import { FDRThemeToggle } from '@/components/front-desk-role/fdr-theme-toggle';
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { ClockDisplay } from '@/components/front-desk-role/clock-display';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const ClockPage = () => {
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
    <SidebarProvider>
      <div className="flex h-screen w-full overflow-hidden font-saprona bg-white text-neutral-900 dark:bg-black dark:text-neutral-100">
        <FdrSidebar />

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <header className="h-16 shrink-0 flex items-center justify-between px-4 sm:px-6 border-b border-neutral-200 dark:border-[#1e1e1e] bg-white dark:bg-black">
            <div className="flex items-center gap-3">
              <SidebarTrigger className="sm:hidden" />
              <FDRThemeToggle />
              <FDRProfileDropdown />
            </div>
          </header>

          <main className="flex-1 flex items-center justify-center p-6">
            <div className="text-center w-full max-w-8xl">
              <h1 className="text-2xl font-semibold mb-2 text-neutral-900 dark:text-neutral-100">
                Welcome, {session?.user?.name?.split(' ')[0] || "User"}!
              </h1>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-8">
                Manage your time with the clock below
              </p>
              <ClockDisplay />
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

export default ClockPage;